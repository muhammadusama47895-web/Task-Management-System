import { defineConfig } from 'vitest/config';

/** API test-suite: Supertest + MongoDB (in-memory, or MONGODB_URI_TEST in CI). */
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/helpers/env.js'],
    globalSetup: ['./tests/helpers/globalSetup.js'], // one in-memory MongoDB for the whole run
    fileParallelism: false, // one database server, suites run one after another
    testTimeout: 30000,
    hookTimeout: 120000, // first run may download the in-memory MongoDB binary
    coverage: { include: ['src/**/*.js'], exclude: ['src/server.js', 'src/seed/seed.js'] },
  },
});
