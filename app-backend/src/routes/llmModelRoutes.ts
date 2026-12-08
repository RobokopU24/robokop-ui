import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';
import {
  getActiveLlmModelsList,
  getLlmModelsList,
  createLlmModelHandler,
  updateLlmModelHandler,
  deleteLlmModelsHandler,
} from '../controllers/llmModelController';

const router = Router();

router.get('/active', authMiddleware, getActiveLlmModelsList);

router.use(authMiddleware);
router.use(requireFeature('admin'));
router.get('/', getLlmModelsList);
router.post('/', createLlmModelHandler);
router.put('/:id', updateLlmModelHandler);
router.delete('/', deleteLlmModelsHandler);

export default router;
