import { NextFunction, Request, RequestHandler, Response } from 'express';

interface AuthUser {
  id: string;
  features?: string[];
}

export const requireStrictFeature = (featureId: string): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const reqUser = req.user as AuthUser | undefined;

    if (!reqUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!reqUser.features?.includes(featureId)) {
      res.status(403).json({
        error: `Forbidden: Missing required feature '${featureId}'`,
      });
      return;
    }

    next();
  };
};
