/** Return a copy of `obj` containing only the allowed keys that are actually present (mass-assignment protection). */
module.exports = function pick(obj, keys) {
  return keys.reduce((acc, k) => {
    if (obj && obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});
};
