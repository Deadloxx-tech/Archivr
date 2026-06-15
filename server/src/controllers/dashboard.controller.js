import Task from '../models/Task.js';
import DashboardLayout from '../models/DashboardLayout.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/v1/dashboard/layout
export const getLayout = catchAsync(async (req, res) => {
  const { workspaceId } = req.query;
  let layout = await DashboardLayout.findOne({ userId: req.userId, workspaceId });

  if (!layout) {
    // Create default layout
    layout = await DashboardLayout.create({
      userId: req.userId,
      workspaceId,
      widgets: [
        { id: 'w1', type: 'task_today', position: { x: 0, y: 0, w: 1, h: 2 }, config: {} },
        { id: 'w2', type: 'calendar_mini', position: { x: 1, y: 0, w: 1, h: 1 }, config: {} },
        { id: 'w3', type: 'upcoming_tasks', position: { x: 1, y: 1, w: 1, h: 1 }, config: {} },
        { id: 'w4', type: 'recent_activity', position: { x: 2, y: 0, w: 1, h: 1 }, config: {} },
        { id: 'w5', type: 'statistics', position: { x: 0, y: 2, w: 1, h: 1 }, config: {} },
        { id: 'w6', type: 'weekly_progress', position: { x: 2, y: 1, w: 1, h: 1 }, config: {} },
      ],
    });
  }

  res.json({ success: true, data: { layout } });
});

// PUT /api/v1/dashboard/layout
export const saveLayout = catchAsync(async (req, res) => {
  const { workspaceId, widgets } = req.body;
  const layout = await DashboardLayout.findOneAndUpdate(
    { userId: req.userId, workspaceId },
    { widgets },
    { new: true, upsert: true }
  );
  res.json({ success: true, data: { layout } });
});

// GET /api/v1/dashboard/stats
export const getStats = catchAsync(async (req, res) => {
  const taskCounts = await Task.aggregate([
    { $match: { assigneeId: req.userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const stats = { total: 0, todo: 0, in_progress: 0, in_review: 0, completed: 0 };
  taskCounts.forEach((tc) => {
    stats[tc._id] = tc.count;
    stats.total += tc.count;
  });

  // Overdue count
  const overdue = await Task.countDocuments({
    assigneeId: req.userId,
    dueDate: { $lt: new Date() },
    status: { $ne: 'completed' },
  });
  stats.overdue = overdue;
  stats.completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  res.json({ success: true, data: { stats } });
});

// GET /api/v1/dashboard/activity
export const getActivity = catchAsync(async (req, res) => {
  // Get recently updated tasks as activity
  const recentTasks = await Task.find({ assigneeId: req.userId })
    .populate('assigneeId', 'name avatar')
    .populate('creatorId', 'name avatar')
    .populate('projectId', 'name')
    .sort({ updatedAt: -1 })
    .limit(10);

  const activity = recentTasks.map((task) => ({
    id: task._id,
    type: task.status === 'completed' ? 'task_completed' : 'task_updated',
    title: task.title,
    project: task.projectId?.name,
    user: task.assigneeId || task.creatorId,
    timestamp: task.updatedAt,
  }));

  res.json({ success: true, data: { activity } });
});

// GET /api/v1/dashboard/weekly-progress
export const getWeeklyProgress = catchAsync(async (req, res) => {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const dailyStats = await Task.aggregate([
    {
      $match: {
        assigneeId: req.userId,
        completedAt: { $gte: weekAgo, $lte: now },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const inProgress = await Task.countDocuments({
    assigneeId: req.userId,
    status: 'in_progress',
  });

  res.json({
    success: true,
    data: { weeklyProgress: { dailyStats, inProgress } },
  });
});
