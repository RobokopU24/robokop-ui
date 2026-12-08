import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      roleId: number;
      roleName: string;
      features: string[];
    };
    byokWs?: import('ws').WebSocket;
    byokSessionToken?: string;
  }
}
