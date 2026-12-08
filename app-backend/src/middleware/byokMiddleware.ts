import { Request, Response, NextFunction, RequestHandler } from 'express';
import { getByokSession } from '../websocket/byokWebSocketServer';

export const byokMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const sessionToken = req.headers['x-byok-session'] as string | undefined;
  if (!sessionToken) {
    res.status(401).json({ error: 'BYOK session token required' });
    return;
  }

  const ws = getByokSession(sessionToken);
  if (!ws) {
    res.status(401).json({ error: 'No active BYOK session found for this token' });
    return;
  }

  req.byokWs = ws;
  req.byokSessionToken = sessionToken;
  next();
};
