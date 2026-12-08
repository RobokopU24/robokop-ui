import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';
import {
  getFeaturesList,
  updateFeatureRolesHandler,
  createFeatureHandler,
  deleteFeaturesHandler,
} from '../controllers/featureController';

const router = Router();

router.use(authMiddleware);
router.use(requireFeature('admin'));
router.get('/', getFeaturesList);
router.post('/', createFeatureHandler);
router.put('/:id', updateFeatureRolesHandler);
router.delete('/', deleteFeaturesHandler);

export default router;
