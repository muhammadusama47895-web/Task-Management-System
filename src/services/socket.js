/**
 * Socket.IO client. One authenticated connection per signed-in browser tab.
 * The server places it in rooms (its user, admins, workspace) and pushes events such as
 * task:created, task:updated, project:updated, notification:new — see DataContext for handlers.
 */
import { API_URL } from './api.js';

/**
 * Loaded on demand (dynamic import) so the Socket.IO client is not part of the initial bundle:
 * visitors on the login page never download it. Resolves to the connected socket.
 */
export async function connectSocket(token) {
  const { io } = await import('socket.io-client');
  return io(API_URL || undefined, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionDelayMax: 10000,
  });
}
