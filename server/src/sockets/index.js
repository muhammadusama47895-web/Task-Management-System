/**
 * Socket.IO server.
 * Clients connect with `auth: { token: <JWT> }`. The handshake is rejected unless the token is valid
 * and the account is active. Each socket joins:
 *   "workspace"   – all signed-in users
 *   "user:<id>"   – private room for that user (all their tabs/devices)
 *   "admins"      – administrators only
 * Controllers broadcast through services/realtime.js; this file only handles connections.
 */
const { Server } = require('socket.io');
const User = require('../models/User');
const { verifyToken } = require('../services/tokenService');
const { setIO, rooms } = require('../services/realtime');
const { corsOptions } = require('../app');
const logger = require('../utils/logger');

/** Users currently online → number of open sockets (for the "online now" indicator). */
const online = new Map();

function onlineUserIds() {
  return [...online.keys()];
}

function initSocket(httpServer) {
  const io = new Server(httpServer, { cors: corsOptions });

  io.use(async (socket, next) => {
    try {
      const { token } = socket.handshake.auth || {};
      if (!token) return next(new Error('Authentication required'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.sub);
      if (!user || user.status !== 'Active') return next(new Error('Account unavailable'));
      socket.data.user = { id: String(user._id), name: user.name, role: user.role };
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const { id, name, role } = socket.data.user;
    socket.join([rooms.workspace, rooms.user(id)]);
    if (role === 'admin') socket.join(rooms.admins);

    online.set(id, (online.get(id) || 0) + 1);
    io.to(rooms.workspace).emit('presence:update', { online: onlineUserIds() });
    logger.info(`Socket connected: ${name} (${role}) – ${socket.id}`);

    socket.on('disconnect', () => {
      const left = (online.get(id) || 1) - 1;
      if (left <= 0) online.delete(id);
      else online.set(id, left);
      io.to(rooms.workspace).emit('presence:update', { online: onlineUserIds() });
      logger.info(`Socket disconnected: ${name} – ${socket.id}`);
    });
  });

  setIO(io);
  return io;
}

module.exports = { initSocket, onlineUserIds };
