/**
 * Consistent response envelope used by every endpoint:
 *   success → { success: true,  data, message? }
 *   failure → { success: false, error: { message, details? } }   (see errorHandler)
 */
function send(res, statusCode, data, message) {
  const body = { success: true, data };
  if (message) body.message = message;
  return res.status(statusCode).json(body);
}

module.exports = {
  ok: (res, data, message) => send(res, 200, data, message),
  created: (res, data, message) => send(res, 201, data, message),
};
