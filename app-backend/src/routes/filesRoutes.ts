import { Router } from 'express';
import { getFiles, getFileSize } from '../controllers/filesController';

const router = Router();

router.get('/:id', getFiles);
router.post('/file-size/', getFileSize);

export default router;
