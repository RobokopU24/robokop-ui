import { Router } from 'express';
import {
  getReleases,
  webhookRelease,
  createRelease,
  updateRelease,
  deleteRelease,
} from '../controllers/releaseController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';

const router = Router();

router.get('/', getReleases);
router.post('/webhook', webhookRelease);

router.use(authMiddleware);
router.use(requireFeature('releases'));

router.post('/', createRelease);
router.put('/:id', updateRelease);
router.delete('/:id', deleteRelease);

export default router;
