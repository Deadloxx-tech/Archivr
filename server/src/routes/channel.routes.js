import { Router } from 'express';
import { getChannels, createChannel, getMessages, sendMessage, deleteMessage } from '../controllers/channel.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);
router.get('/', getChannels);
router.post('/', createChannel);
router.get('/:id/messages', getMessages);
router.post('/:id/messages', sendMessage);
router.delete('/:id/messages/:msgId', deleteMessage);

export default router;
