import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';

// sessionToken -> WebSocket
const byokSessions = new Map<string, WebSocket>();

// sessionToken -> active requestIds (for cleanup on disconnect)
const sessionRequests = new Map<string, Set<string>>();

interface PendingRequestHandlers {
  onChunk: (chunk: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

// requestId -> handlers
const pendingRequests = new Map<string, PendingRequestHandlers>();

export function initByokWebSocketServer(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws/byok' });

  wss.on('connection', (ws: WebSocket) => {
    let sessionToken: string | null = null;

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.type === 'register') {
          sessionToken = msg.sessionToken as string;
          byokSessions.set(sessionToken, ws);
          sessionRequests.set(sessionToken, new Set());
          ws.send(JSON.stringify({ type: 'registered' }));
          return;
        }

        if (msg.type === 'llm-chunk') {
          pendingRequests.get(msg.requestId as string)?.onChunk(msg.chunk as string);
          return;
        }

        if (msg.type === 'llm-done') {
          const handler = pendingRequests.get(msg.requestId as string);
          if (handler) {
            handler.onDone();
            pendingRequests.delete(msg.requestId as string);
            sessionRequests.get(sessionToken!)?.delete(msg.requestId as string);
          }
          return;
        }

        if (msg.type === 'llm-error') {
          const handler = pendingRequests.get(msg.requestId as string);
          if (handler) {
            handler.onError(msg.error as string);
            pendingRequests.delete(msg.requestId as string);
            sessionRequests.get(sessionToken!)?.delete(msg.requestId as string);
          }
          return;
        }
      } catch (e) {
        console.error('BYOK WS message parse error:', e);
      }
    });

    ws.on('close', () => {
      if (!sessionToken) return;
      byokSessions.delete(sessionToken);

      const requestIds = sessionRequests.get(sessionToken);
      if (requestIds) {
        for (const requestId of requestIds) {
          const handler = pendingRequests.get(requestId);
          if (handler) {
            handler.onError('WebSocket connection closed');
            pendingRequests.delete(requestId);
          }
        }
        sessionRequests.delete(sessionToken);
      }
    });
  });
}

export function getByokSession(sessionToken: string): WebSocket | undefined {
  return byokSessions.get(sessionToken);
}

export function registerPendingRequest(
  requestId: string,
  sessionToken: string,
  handlers: PendingRequestHandlers,
): void {
  pendingRequests.set(requestId, handlers);
  sessionRequests.get(sessionToken)?.add(requestId);
}

export function deregisterPendingRequest(requestId: string, sessionToken: string): void {
  pendingRequests.delete(requestId);
  sessionRequests.get(sessionToken)?.delete(requestId);
}
