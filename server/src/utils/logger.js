/** Minimal levelled logger. Silent during automated tests to keep output readable. */
const silent = process.env.NODE_ENV === 'test';
const stamp = () => new Date().toISOString();

module.exports = {
  info: (...a) => !silent && console.log(`[${stamp()}] INFO `, ...a),
  warn: (...a) => !silent && console.warn(`[${stamp()}] WARN `, ...a),
  error: (...a) => !silent && console.error(`[${stamp()}] ERROR`, ...a),
};
