import CalendarEvent from '../models/CalendarEvent.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/v1/calendar/events
export const getEvents = catchAsync(async (req, res) => {
  const { start, end, workspaceId } = req.query;
  const filter = { userId: req.userId };
  if (workspaceId) filter.workspaceId = workspaceId;
  if (start && end) {
    filter.startTime = { $lte: new Date(end) };
    filter.endTime = { $gte: new Date(start) };
  }

  const events = await CalendarEvent.find(filter).sort({ startTime: 1 });
  res.json({ success: true, data: { events } });
});

// POST /api/v1/calendar/events
export const createEvent = catchAsync(async (req, res) => {
  const event = await CalendarEvent.create({ ...req.body, userId: req.userId });
  res.status(201).json({ success: true, data: { event } });
});

// GET /api/v1/calendar/events/:id
export const getEvent = catchAsync(async (req, res) => {
  const event = await CalendarEvent.findById(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');
  res.json({ success: true, data: { event } });
});

// PATCH /api/v1/calendar/events/:id
export const updateEvent = catchAsync(async (req, res) => {
  const event = await CalendarEvent.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!event) throw ApiError.notFound('Event not found');
  res.json({ success: true, data: { event } });
});

// DELETE /api/v1/calendar/events/:id
export const deleteEvent = catchAsync(async (req, res) => {
  const event = await CalendarEvent.findByIdAndDelete(req.params.id);
  if (!event) throw ApiError.notFound('Event not found');
  res.json({ success: true, data: { message: 'Event deleted' } });
});

// GET /api/v1/calendar/sync - Task deadlines as calendar events
export const syncTaskDeadlines = catchAsync(async (req, res) => {
  const { workspaceId, start, end } = req.query;
  const filter = {
    assigneeId: req.userId,
    dueDate: { $ne: null },
    status: { $ne: 'completed' },
  };
  if (start && end) {
    filter.dueDate.$gte = new Date(start);
    filter.dueDate.$lte = new Date(end);
  }

  const tasks = await Task.find(filter).populate('projectId', 'name color');

  const events = tasks.map((task) => ({
    _id: `task-${task._id}`,
    title: task.title,
    startTime: task.dueDate,
    endTime: task.dueDate,
    allDay: true,
    type: 'deadline',
    color: task.projectId?.color || '#DC2626',
    taskId: task._id,
    projectId: task.projectId?._id,
  }));

  res.json({ success: true, data: { events } });
});
