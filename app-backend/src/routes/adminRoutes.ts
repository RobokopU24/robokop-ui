import { Router } from 'express';
import {
  deleteUsers,
  editUserRole,
  getDefaultPrompts,
  getUserList,
  updateDefaultPrompt,
} from '../controllers/adminController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';
import { requireStrictFeature } from '../middleware/strictFeatureMiddleware';

const router = Router();

router.use(authMiddleware);
router.use(requireFeature('admin'));
router.get('/users', getUserList);
router.put('/user-role', editUserRole);
router.delete('/users', deleteUsers);
router.get('/prompts', getDefaultPrompts);
router.put('/prompts/:type', requireStrictFeature('summary-prompt-editor'), updateDefaultPrompt);

export default router;
