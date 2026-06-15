import { Router } from 'express';
import { getNotifications, getUnreadCount, markRead, markAllRead, deleteNotification } from '../controllers/notification.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/:id', deleteNotification);

export default router;
