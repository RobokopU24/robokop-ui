import { Router } from 'express';
import { getGraphMetadata } from '../controllers/graphMetadataController';

const router = Router();

router.get('/:graphName', getGraphMetadata);

export default router;
