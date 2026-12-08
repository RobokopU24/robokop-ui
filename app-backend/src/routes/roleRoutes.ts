import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';
import {
  getRolesList,
  deleteRolesHandler,
  createRoleHandler,
  updateRoleHandler,
} from '../controllers/roleController';

const router = Router();

router.get('/', getRolesList);
router.use(authMiddleware);
router.use(requireFeature('admin'));
router.post('/', createRoleHandler);
router.put('/:id', updateRoleHandler);
router.delete('/', deleteRolesHandler);

export default router;
