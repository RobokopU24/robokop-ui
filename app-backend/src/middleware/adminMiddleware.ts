import { Request, Response, NextFunction, RequestHandler } from 'express';

export const adminMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const reqUser = req.user as { id: string; roleName?: string; features?: string[] } | undefined;
  const roleName = reqUser?.roleName?.toLowerCase();

  if (roleName !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Admin role required' });
    return;
  }
  next();
};
