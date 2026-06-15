import mongoose from 'mongoose';

const dashboardLayoutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    widgets: [
      {
        id: { type: String, required: true },
        type: {
          type: String,
          enum: ['task_today', 'calendar_mini', 'upcoming_tasks', 'recent_activity', 'statistics', 'weekly_progress', 'project_overview'],
          required: true,
        },
        position: {
          x: { type: Number, default: 0 },
          y: { type: Number, default: 0 },
          w: { type: Number, default: 1 },
          h: { type: Number, default: 1 },
        },
        config: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
  },
  {
    timestamps: true,
  }
);

dashboardLayoutSchema.index({ userId: 1, workspaceId: 1 }, { unique: true });

const DashboardLayout = mongoose.model('DashboardLayout', dashboardLayoutSchema);
export default DashboardLayout;
