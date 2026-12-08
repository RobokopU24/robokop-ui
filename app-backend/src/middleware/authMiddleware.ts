import { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { getUserById } from '../services/userService';

interface JwtPayload {
  userId: string;
}

export const authMiddleware: RequestHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    const user = await getUserById(payload.userId);

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account has been deactivated' });
      return;
    }

    const featureIds = user.role?.features?.map((f) => f.featureId) || [];

    req.user = {
      id: payload.userId,
      roleId: user.roleId,
      roleName: user.role?.roleName || 'User',
      features: featureIds,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }
};
