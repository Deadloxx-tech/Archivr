import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['task_assigned', 'task_due', 'comment_added', 'mention', 'project_invite', 'message'],
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    metadata: {
      taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
      projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
      channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel' },
      actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
