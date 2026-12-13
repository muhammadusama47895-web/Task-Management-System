/**
 * Centralised, validated environment configuration.
 * Every setting comes from environment variables (see .env.example) so that
 * no secrets or credentials are ever hard-coded in the source.
 */
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isTest = NODE_ENV === 'test';

const config = {
  env: NODE_ENV,
  isTest,
  isProduction: NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  // Comma-separated list of allowed browser origins, e.g. "http://localhost:5173,https://my-app.vercel.app"
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  bcryptRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || (isTest ? 4 : 12),
  seedOnStart: process.env.SEED_ON_START === 'true',
  seed: {
    adminPassword: process.env.SEED_ADMIN_PASSWORD,
    employeePassword: process.env.SEED_EMPLOYEE_PASSWORD,
  },
};

/** Fail fast at start-up if a required secret is missing (tests inject their own). */
function assertConfig() {
  const missing = [];
  if (!config.mongoUri) missing.push('MONGODB_URI');
  if (!config.jwt.secret) missing.push('JWT_SECRET');
  if (missing.length) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}. Copy server/.env.example to server/.env.`);
  }
  if (config.isProduction && config.jwt.secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
}

module.exports = { config, assertConfig };
