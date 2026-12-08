import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { registerPendingRequest, deregisterPendingRequest } from '../websocket/byokWebSocketServer';

export async function byokTunnel(
  prompt: string,
  req: Request,
  res: Response,
  modelId?: string,
): Promise<void> {
  const requestId = randomUUID();
  const ws = req.byokWs!;
  const sessionToken = req.byokSessionToken!;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Transfer-Encoding', 'chunked');

  await new Promise<void>((resolve) => {
    const cleanup = () => {
      deregisterPendingRequest(requestId, sessionToken);
      ws.removeListener('close', onWsClose);
    };

    const onWsClose = () => {
      cleanup();
      if (!res.writableEnded) {
        res.write('\n\n**Error:** Connection lost');
        res.end();
      }
      resolve();
    };

    registerPendingRequest(requestId, sessionToken, {
      onChunk: (chunk) => {
        if (!res.writableEnded) res.write(chunk);
      },
      onDone: () => {
        cleanup();
        if (!res.writableEnded) res.end();
        resolve();
      },
      onError: (error) => {
        cleanup();
        if (!res.writableEnded) {
          res.write(`\n\n**Error:** ${error}`);
          res.end();
        }
        resolve();
      },
    });

    ws.once('close', onWsClose);
    ws.send(JSON.stringify({ type: 'llm-request', requestId, prompt, modelId }));
  });
}
