/**
 * CLI: `npm run seed` (keeps self-registered users) or `npm run seed -- --fresh` (removes every non-demo user).
 */
const { config, assertConfig } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('./seedService');

(async () => {
  try {
    assertConfig();
    await connectDB(config.mongoUri, { retries: 1 });
    await seedDatabase({ keepExtraUsers: !process.argv.includes('--fresh') });
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
})();
