import { Router } from 'express';
import { createTask, getTasks, getTask, updateTask, deleteTask, updateStatus, getMyTasks, getTodayTasks, getUpcomingTasks } from '../controllers/task.controller.js';
import { getComments, createComment, updateComment, deleteComment } from '../controllers/comment.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);

// Special routes first (before /:id pattern)
router.get('/my', getMyTasks);
router.get('/today', getTodayTasks);
router.get('/upcoming', getUpcomingTasks);

router.post('/', createTask);
router.get('/', getTasks);
router.get('/:id', getTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);
router.patch('/:id/status', updateStatus);

// Comments nested under tasks
router.get('/:taskId/comments', getComments);
router.post('/:taskId/comments', createComment);
router.patch('/:taskId/comments/:commentId', updateComment);
router.delete('/:taskId/comments/:commentId', deleteComment);

export default router;
