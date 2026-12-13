import { io, Socket } from 'socket.io-client';
import { getStoredToken, getWsBaseUrl } from './api';

export function connectRealtimeSocket(): Socket | null {
  const token = getStoredToken();
  if (!token || typeof window === 'undefined') return null;

  return io(`${getWsBaseUrl()}/realtime`, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
  });
}
