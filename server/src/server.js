/**
 * Entry point: validates configuration, connects to MongoDB, starts HTTP + Socket.IO.
 */
const http = require('http');
const { config, assertConfig } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');
const { initSocket } = require('./sockets');
const User = require('./models/User');
const { seedDatabase } = require('./seed/seedService');
const { migrateAvatarColors } = require('./seed/migrations');
const logger = require('./utils/logger');

async function start() {
  assertConfig();
  await connectDB(config.mongoUri);

  if (config.seedOnStart && (await User.estimatedDocumentCount()) === 0) {
    logger.info('Empty database detected – seeding demo data (SEED_ON_START=true)…');
    await seedDatabase();
  }
  await migrateAvatarColors();

  const server = http.createServer(createApp());
  const io = initSocket(server);
  server.listen(config.port, () => logger.info(`TaskFlow API listening on port ${config.port} (${config.env})`));

  // Graceful shutdown so Docker stop doesn't cut requests mid-flight.
  const shutdown = (signal) => {
    logger.info(`${signal} received – shutting down…`);
    io.close();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  logger.error('Failed to start server:', err.message);
  process.exit(1);
});
