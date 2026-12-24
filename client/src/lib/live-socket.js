import { io } from 'socket.io-client';
import { API_BASE_URL } from '@/lib/constants';
import { tokenStorage } from '@/lib/token-storage';
import { authService } from '@/services';

export function createLiveSocket(scope, setStatus = () => {}) {
  const origin = new URL(API_BASE_URL, window.location.origin).origin;
  const socket = io(origin, {
    transports: ['websocket'],
    // Use a path that also matches Vercel's rewrite without a trailing slash.
    path: '/socket.io/live',
    addTrailingSlash: false,
    autoConnect: false,
    auth: (callback) => callback({ ...scope, token: tokenStorage.getAccessToken() }),
  });
  let active = true;
  let refreshing = false;

  // The existing HTTP client refreshes expired login tokens.
  async function renew(expiredToken) {
    if (refreshing) return;
    refreshing = true;
    setStatus('Reconnecting…');
    try {
      await authService.getCurrentUser();
      if (expiredToken && tokenStorage.getAccessToken() === expiredToken) {
        if (active) setStatus('Sign in again to reconnect');
        return;
      }
      if (active) socket.connect();
    } catch {
      if (active) setStatus('Could not reconnect');
    } finally {
      refreshing = false;
    }
  }
  socket.on('session:expired', renew);
  socket.on('connect_error', (error) => {
    if (error.message === 'Token expired') return renew(tokenStorage.getAccessToken());
    setStatus(socket.active ? 'Reconnecting…' : error.message);
  });

  function close() {
    active = false;
    socket.removeAllListeners();
    socket.disconnect();
  }
  return { socket, close };
}
