import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    color: {
      type: String,
      default: '#2D5A3D',
    },
    icon: {
      type: String,
      default: '📋',
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    defaultView: {
      type: String,
      enum: ['board', 'list', 'calendar'],
      default: 'board',
    },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['lead', 'member', 'viewer'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    startDate: Date,
    endDate: Date,
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ workspaceId: 1, status: 1 });
projectSchema.index({ 'members.userId': 1 });

const Project = mongoose.model('Project', projectSchema);
export default Project;
