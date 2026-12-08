import { Request, Response, RequestHandler } from 'express';
import * as citationService from '../services/citationService';

export const getCitations: RequestHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    const lastCacheDate = await citationService.getLastCacheDate();
    if (lastCacheDate && new Date().getTime() - lastCacheDate.getTime() < 24 * 60 * 60 * 1000) {
      const cachedCitations = await citationService.getCachedCitations();
      res.send(cachedCitations);
      return;
    }
    const response = await citationService.cacheCitations();
    res.send(response.citations);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to get user list' });
  }
};
