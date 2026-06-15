import { Router } from 'express';
import { getEvents, createEvent, getEvent, updateEvent, deleteEvent, syncTaskDeadlines } from '../controllers/calendar.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);
router.get('/events', getEvents);
router.post('/events', createEvent);
router.get('/sync', syncTaskDeadlines);
router.get('/events/:id', getEvent);
router.patch('/events/:id', updateEvent);
router.delete('/events/:id', deleteEvent);

export default router;
