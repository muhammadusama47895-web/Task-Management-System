/**
 * Vitest global setup: runs once, in the main process, before any test file.
 *
 * Starts ONE throwaway in-memory MongoDB for the whole run (unless MONGODB_URI_TEST is given,
 * e.g. the MongoDB service container in GitHub Actions). Doing it here – instead of in every
 * file's beforeAll – means a first-time download of the mongod binary happens once, outside
 * the per-file hook timeout, rather than several test files racing for the same download.
 * Each test file still uses its own uniquely named database (see db.js), which it drops afterwards.
 * This never touches the real (Docker) TaskFlow database.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async function globalSetup() {
  if (process.env.MONGODB_URI_TEST) return undefined;

  const memoryServer = await MongoMemoryServer.create();
  // Inherited by the test worker processes, which Vitest starts after this function resolves.
  process.env.TASKFLOW_TEST_MEMORY_URI = memoryServer.getUri();

  return async function globalTeardown() {
    delete process.env.TASKFLOW_TEST_MEMORY_URI;
    await memoryServer.stop();
  };
};
