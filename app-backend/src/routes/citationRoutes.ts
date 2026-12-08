import { Router } from 'express';

import { getCitations } from '../controllers/citationController';

const router = Router();

router.get('/', getCitations);

export default router;
