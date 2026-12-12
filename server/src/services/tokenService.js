/** JWT helpers. The token's subject is the user id; role is included for convenience only — the server re-reads the user on every request. */
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
const verifyToken = (token) => jwt.verify(token, config.jwt.secret);

module.exports = { signToken, verifyToken };
