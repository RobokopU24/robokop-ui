import { Request, Response, RequestHandler } from 'express';
import { buildQueryFromEnglish } from '../services/nlToQueryService';

export const nlToQueryHandler: RequestHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question) {
      res.status(400).json({ error: 'Invalid request body: question must be a non-empty string' });
      return;
    }

    const result = await buildQueryFromEnglish(question);
    res.json(result);
  } catch (err) {
    console.error('Error in nlToQueryHandler:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to convert question to query',
    });
  }
};
