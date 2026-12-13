const mongoose = require('mongoose');
const logger = require('../utils/logger');

/** Open the Mongoose connection. Retries a few times so Docker start-up races don't crash the API. */
async function connectDB(uri, { retries = 5, delayMs = 3000 } = {}) {
  mongoose.set('strictQuery', true);
  for (let attempt = 1; ; attempt += 1) {
    try {
      await mongoose.connect(uri);
      logger.info(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);
      return mongoose.connection;
    } catch (err) {
      if (attempt >= retries) throw err;
      logger.warn(`MongoDB connection failed (attempt ${attempt}/${retries}): ${err.message}. Retrying in ${delayMs}ms…`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

async function disconnectDB() {
  await mongoose.connection.close();
}

/** Human-readable connection state for the health-check endpoint. */
function dbState() {
  return ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, disconnectDB, dbState };
