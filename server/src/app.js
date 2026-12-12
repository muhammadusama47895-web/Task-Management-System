/**
 * Express application (HTTP layer only). Kept separate from server.js so tests
 * can import the app with Supertest without opening a network port.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const { config } = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

/** Only allow browser requests from configured front-end origins. */
const corsOptions = {
  origin(origin, cb) {
    // Requests without an Origin header (curl, server-to-server, health checks) are allowed.
    if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
};

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // correct client IPs behind Docker/NGINX/hosting proxies (rate limiting)

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  if (!config.isTest) app.use(morgan(config.isProduction ? 'combined' : 'dev'));

  app.get('/', (_req, res) => res.json({ success: true, data: { name: 'TaskFlow API', docs: '/api/health' } }));
  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp, corsOptions };
