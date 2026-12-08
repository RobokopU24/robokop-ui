import { Request, Response, NextFunction, RequestHandler } from 'express';

export const premiumMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const reqUser = req.user as { id: string; roleName?: string; features?: string[] } | undefined;
  const roleName = reqUser?.roleName?.toLowerCase();

  if (roleName !== 'premium' && roleName !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Premium role required' });
    return;
  }
  next();
};
