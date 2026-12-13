/**
 * Authentication & authorisation middleware.
 *  authenticate  – verifies the "Authorization: Bearer <JWT>" header and loads req.user
 *  authorize(…)  – allows only the listed roles (enforced on the server, not just hidden in the UI)
 */
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../services/tokenService');

async function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw ApiError.unauthorized('Your session is invalid or has expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists.');
  if (user.status !== 'Active') throw ApiError.unauthorized('This account has been deactivated.');

  req.user = user;
  next();
}

const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden();
    next();
  };

module.exports = { authenticate, authorize, requireAdmin: authorize('admin') };
