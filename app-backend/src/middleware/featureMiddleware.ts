import { Request, Response, NextFunction, RequestHandler } from 'express';

interface AuthUser {
  id: string;
  roleId: number;
  roleName: string;
  features: string[];
}

export const requireFeature = (featureId: string): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const reqUser = req.user as AuthUser | undefined;
    console.log(`Checking feature '${featureId}' for user:`, reqUser);

    if (!reqUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (reqUser.roleName?.toLowerCase() === 'admin') {
      next();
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
