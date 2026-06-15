import { Router } from 'express';
import { createProject, getProjects, getProject, updateProject, deleteProject, addMember, removeMember } from '../controllers/project.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);
router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);

export default router;
