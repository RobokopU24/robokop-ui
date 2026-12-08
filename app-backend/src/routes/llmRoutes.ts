import { Router, Request, Response, NextFunction, RequestHandler } from 'express';
import {
  getPromptTemplates,
  streamKGNodesSummary,
  streamSummaries,
  streamTableSummary,
} from '../controllers/llm';
import { nlToQueryHandler } from '../controllers/nlToQueryController';
import {
  createSavedPromptHandler,
  deleteSavedPromptHandler,
  listSavedPromptsHandler,
  updateSavedPromptHandler,
} from '../controllers/savedPromptController';
import { authMiddleware } from '../middleware/authMiddleware';
import { byokMiddleware } from '../middleware/byokMiddleware';
import { requireFeature } from '../middleware/featureMiddleware';
import { requireStrictFeature } from '../middleware/strictFeatureMiddleware';

const router = Router();
const SUMMARY_PROMPT_EDITOR_FEATURE = 'summary-prompt-editor';

// Summary routes are accessible either through a validated BYOK tunnel or
// through the server LLM when the authenticated user has the required feature.
function byokOrFeature(featureId: string): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.headers['x-byok-session']) {
      byokMiddleware(req, res, next);
      return;
    }

    authMiddleware(req, res, () => requireFeature(featureId)(req, res, next));
  };
}

const promptFeatures: Record<string, string> = {
  'article-summary': 'publication-summary',
  'kg-nodes-summary': 'kg-nodes-summary',
  'table-summary': 'table-summary',
};

const byokOrPromptFeature: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (req.headers['x-byok-session']) {
    byokMiddleware(req, res, next);
    return;
  }

  authMiddleware(req, res, () => {
    const promptType = typeof req.query.type === 'string' ? req.query.type : '';
    const featureId = promptFeatures[promptType];
    if (!featureId) {
      res.status(400).json({ error: 'A valid prompt type is required' });
      return;
    }
    requireFeature(featureId)(req, res, next);
  });
};

const requireSummaryPromptEditorWhenCustomTemplate: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (typeof req.body?.promptTemplate !== 'string') {
    next();
    return;
  }

  authMiddleware(req, res, () =>
    requireStrictFeature(SUMMARY_PROMPT_EDITOR_FEATURE)(req, res, next),
  );
};

router.post(
  '/stream-summaries',
  byokOrFeature('publication-summary'),
  requireSummaryPromptEditorWhenCustomTemplate,
  streamSummaries,
);
router.post(
  '/stream-kg-nodes-summary',
  byokOrFeature('kg-nodes-summary'),
  requireSummaryPromptEditorWhenCustomTemplate,
  streamKGNodesSummary,
);
router.post(
  '/stream-table-summary',
  byokOrFeature('table-summary'),
  requireSummaryPromptEditorWhenCustomTemplate,
  streamTableSummary,
);
router.post(
  '/nl-to-query',
  authMiddleware,
  requireFeature('question-builder-ai'),
  nlToQueryHandler,
);
router.get('/prompts', byokOrPromptFeature, getPromptTemplates);

router.get('/saved-prompts', authMiddleware, listSavedPromptsHandler);
router.post(
  '/saved-prompts',
  authMiddleware,
  requireStrictFeature(SUMMARY_PROMPT_EDITOR_FEATURE),
  createSavedPromptHandler,
);
router.put(
  '/saved-prompts/:id',
  authMiddleware,
  requireStrictFeature(SUMMARY_PROMPT_EDITOR_FEATURE),
  updateSavedPromptHandler,
);
router.delete(
  '/saved-prompts/:id',
  authMiddleware,
  requireStrictFeature(SUMMARY_PROMPT_EDITOR_FEATURE),
  deleteSavedPromptHandler,
);

export default router;
