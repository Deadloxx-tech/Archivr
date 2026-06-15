import Comment from '../models/Comment.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/v1/tasks/:taskId/comments
export const getComments = catchAsync(async (req, res) => {
  const comments = await Comment.find({ taskId: req.params.taskId })
    .populate('authorId', 'name email avatar')
    .sort({ createdAt: 1 });
  res.json({ success: true, data: { comments } });
});

// POST /api/v1/tasks/:taskId/comments
export const createComment = catchAsync(async (req, res) => {
  const comment = await Comment.create({
    taskId: req.params.taskId,
    authorId: req.userId,
    content: req.body.content,
  });
  const populated = await Comment.findById(comment._id).populate('authorId', 'name email avatar');
  res.status(201).json({ success: true, data: { comment: populated } });
});

// PATCH /api/v1/tasks/:taskId/comments/:commentId
export const updateComment = catchAsync(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) throw ApiError.notFound('Comment not found');
  if (comment.authorId.toString() !== req.userId.toString()) {
    throw ApiError.forbidden('You can only edit your own comments');
  }
  comment.content = req.body.content;
  await comment.save();
  const populated = await Comment.findById(comment._id).populate('authorId', 'name email avatar');
  res.json({ success: true, data: { comment: populated } });
});

// DELETE /api/v1/tasks/:taskId/comments/:commentId
export const deleteComment = catchAsync(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment) throw ApiError.notFound('Comment not found');
  if (comment.authorId.toString() !== req.userId.toString()) {
    throw ApiError.forbidden('You can only delete your own comments');
  }
  await comment.deleteOne();
  res.json({ success: true, data: { message: 'Comment deleted' } });
});
