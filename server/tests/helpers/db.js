/**
 * Test database lifecycle.
 * Uses MONGODB_URI_TEST when provided (e.g. the MongoDB service container in GitHub Actions);
 * otherwise the shared in-memory MongoDB started once by globalSetup.js. Only if neither is
 * available (e.g. a runner that skips the global setup) does it start its own in-memory server.
 */
const mongoose = require('mongoose');

let memoryServer;

async function connect() {
  let uri = process.env.MONGODB_URI_TEST || process.env.TASKFLOW_TEST_MEMORY_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  // A unique database per test file keeps suites independent.
  await mongoose.connect(uri, { dbName: `taskflow_test_${process.pid}_${Date.now()}` });
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function clear() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

async function close() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connect, clear, close };
