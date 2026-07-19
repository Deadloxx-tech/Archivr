import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// POST /api/v1/projects
export const createProject = catchAsync(async (req, res) => {
  const { workspaceId, name, description, color, icon, startDate, endDate } = req.body;

  const project = await Project.create({
    workspaceId,
    name,
    description,
    color,
    icon,
    startDate,
    endDate,
    members: [{ userId: req.userId, role: 'lead' }],
  });

  res.status(201).json({ success: true, data: { project } });
});

// GET /api/v1/projects
export const getProjects = catchAsync(async (req, res) => {
  const { workspaceId, status } = req.query;
  const filter = { 'members.userId': req.userId };
  if (workspaceId) filter.workspaceId = workspaceId;
  if (status) filter.status = status;

  const projects = await Project.find(filter)
    .populate('members.userId', 'name email avatar')
    .sort({ updatedAt: -1 });

  // Optimize: Batch fetch task statistics for all retrieved projects in a single aggregation
  // query, avoiding the N+1 query pattern.
  const projectIds = projects.map((p) => p._id);

  const taskCountsAggregated = await Task.aggregate([
    { $match: { projectId: { $in: projectIds } } },
    { $group: { _id: { projectId: '$projectId', status: '$status' }, count: { $sum: 1 } } },
  ]);

  // Create an O(1) Map of project statistics
  const projectStatsMap = new Map();
  taskCountsAggregated.forEach((tc) => {
    if (tc._id && tc._id.projectId) {
      const pId = tc._id.projectId.toString();
      const status = tc._id.status;
      const count = tc.count;

      if (!projectStatsMap.has(pId)) {
        projectStatsMap.set(pId, { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 });
      }
      const stats = projectStatsMap.get(pId);
      if (status in stats) {
        stats[status] = count;
      }
      stats.total += count;
    }
  });

  const projectsWithStats = projects.map((project) => {
    const stats = projectStatsMap.get(project._id.toString()) || {
      total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0
    };
    stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
    return { ...project.toObject(), stats };
  });

  res.json({ success: true, data: { projects: projectsWithStats } });
});

// GET /api/v1/projects/:id
export const getProject = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('members.userId', 'name email avatar jobTitle');

  if (!project) throw ApiError.notFound('Project not found');

  // Get task stats
  const taskCounts = await Task.aggregate([
    { $match: { projectId: project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const stats = { total: 0, completed: 0, todo: 0, in_progress: 0, in_review: 0 };
  taskCounts.forEach((tc) => {
    stats[tc._id] = tc.count;
    stats.total += tc.count;
  });
  stats.progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  res.json({ success: true, data: { project: { ...project.toObject(), stats } } });
});

// PATCH /api/v1/projects/:id
export const updateProject = catchAsync(async (req, res) => {
  const { name, description, color, icon, status, defaultView, startDate, endDate } = req.body;
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { name, description, color, icon, status, defaultView, startDate, endDate },
    { new: true, runValidators: true }
  );
  if (!project) throw ApiError.notFound('Project not found');
  res.json({ success: true, data: { project } });
});

// DELETE /api/v1/projects/:id
export const deleteProject = catchAsync(async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  // Cascade delete tasks
  await Task.deleteMany({ projectId: project._id });
  res.json({ success: true, data: { message: 'Project deleted' } });
});

// POST /api/v1/projects/:id/members
export const addMember = catchAsync(async (req, res) => {
  const { userId, role } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');

  const existing = project.members.find((m) => m.userId.toString() === userId);
  if (existing) throw ApiError.conflict('User is already a member');

  project.members.push({ userId, role: role || 'member' });
  await project.save();

  const updated = await Project.findById(project._id).populate('members.userId', 'name email avatar');
  res.json({ success: true, data: { project: updated } });
});

// DELETE /api/v1/projects/:id/members/:userId
export const removeMember = catchAsync(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');

  project.members = project.members.filter((m) => m.userId.toString() !== req.params.userId);
  await project.save();
  res.json({ success: true, data: { project } });
});
