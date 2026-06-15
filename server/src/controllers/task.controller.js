import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// POST /api/v1/tasks
export const createTask = catchAsync(async (req, res) => {
  const { projectId, parentTaskId, title, description, status, priority, assigneeId, dueDate, labels } = req.body;

  // Get next position
  const lastTask = await Task.findOne({ projectId, status: status || 'todo' }).sort({ position: -1 });
  const position = lastTask ? lastTask.position + 1 : 0;

  const task = await Task.create({
    projectId,
    parentTaskId,
    title,
    description,
    status,
    priority,
    assigneeId,
    creatorId: req.userId,
    dueDate,
    labels,
    position,
  });

  const populated = await Task.findById(task._id)
    .populate('assigneeId', 'name email avatar')
    .populate('creatorId', 'name email avatar');

  res.status(201).json({ success: true, data: { task: populated } });
});

// GET /api/v1/tasks
export const getTasks = catchAsync(async (req, res) => {
  const { projectId, status, priority, assigneeId, dueFrom, dueTo, search, sortBy, sortOrder, page, limit } = req.query;

  const filter = {};
  if (projectId) filter.projectId = projectId;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assigneeId) filter.assigneeId = assigneeId;
  if (dueFrom || dueTo) {
    filter.dueDate = {};
    if (dueFrom) filter.dueDate.$gte = new Date(dueFrom);
    if (dueTo) filter.dueDate.$lte = new Date(dueTo);
  }
  if (search) {
    filter.$text = { $search: search };
  }

  // Filter to only top-level tasks (not subtasks) unless explicitly queried
  if (!req.query.includeSubtasks) {
    filter.parentTaskId = null;
  }

  const sort = {};
  if (sortBy) {
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
  } else {
    sort.position = 1;
  }

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = Math.min(parseInt(limit, 10) || 50, 100);
  const skip = (pageNum - 1) * limitNum;

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('assigneeId', 'name email avatar')
      .populate('creatorId', 'name email avatar')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    Task.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { tasks },
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
});

// GET /api/v1/tasks/:id
export const getTask = catchAsync(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assigneeId', 'name email avatar')
    .populate('creatorId', 'name email avatar');

  if (!task) throw ApiError.notFound('Task not found');

  // Get subtasks
  const subtasks = await Task.find({ parentTaskId: task._id })
    .populate('assigneeId', 'name email avatar')
    .sort({ position: 1 });

  res.json({ success: true, data: { task, subtasks } });
});

// PATCH /api/v1/tasks/:id
export const updateTask = catchAsync(async (req, res) => {
  const updates = {};
  const allowedFields = ['title', 'description', 'status', 'priority', 'assigneeId', 'dueDate', 'labels', 'position'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  // Handle completedAt
  if (updates.status === 'completed') {
    updates.completedAt = new Date();
  } else if (updates.status && updates.status !== 'completed') {
    updates.completedAt = null;
  }

  const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
    .populate('assigneeId', 'name email avatar')
    .populate('creatorId', 'name email avatar');

  if (!task) throw ApiError.notFound('Task not found');

  res.json({ success: true, data: { task } });
});

// DELETE /api/v1/tasks/:id
export const deleteTask = catchAsync(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw ApiError.notFound('Task not found');
  // Delete subtasks
  await Task.deleteMany({ parentTaskId: task._id });
  res.json({ success: true, data: { message: 'Task deleted' } });
});

// PATCH /api/v1/tasks/:id/status - Quick status change for kanban
export const updateStatus = catchAsync(async (req, res) => {
  const { status, position } = req.body;

  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { status, position, ...(status === 'completed' ? { completedAt: new Date() } : { completedAt: null }) },
    { new: true }
  )
    .populate('assigneeId', 'name email avatar')
    .populate('creatorId', 'name email avatar');

  if (!task) throw ApiError.notFound('Task not found');
  res.json({ success: true, data: { task } });
});

// GET /api/v1/tasks/my - Tasks assigned to current user
export const getMyTasks = catchAsync(async (req, res) => {
  const tasks = await Task.find({ assigneeId: req.userId, status: { $ne: 'completed' } })
    .populate('assigneeId', 'name email avatar')
    .populate('projectId', 'name color')
    .sort({ dueDate: 1, priority: 1 });

  res.json({ success: true, data: { tasks } });
});

// GET /api/v1/tasks/today
export const getTodayTasks = catchAsync(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const tasks = await Task.find({
    assigneeId: req.userId,
    dueDate: { $gte: today, $lt: tomorrow },
    status: { $ne: 'completed' },
  })
    .populate('assigneeId', 'name email avatar')
    .populate('projectId', 'name color');

  res.json({ success: true, data: { tasks } });
});

// GET /api/v1/tasks/upcoming
export const getUpcomingTasks = catchAsync(async (req, res) => {
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const tasks = await Task.find({
    assigneeId: req.userId,
    dueDate: { $gte: today, $lte: nextWeek },
    status: { $ne: 'completed' },
  })
    .populate('assigneeId', 'name email avatar')
    .populate('projectId', 'name color')
    .sort({ dueDate: 1 });

  res.json({ success: true, data: { tasks } });
});
