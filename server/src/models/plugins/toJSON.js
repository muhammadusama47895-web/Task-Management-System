/**
 * Mongoose plugin: shape every document for the API.
 *  - exposes `id` (string) instead of `_id`, drops `__v`
 *  - converts the listed calendar-date fields to "YYYY-MM-DD" strings, which the React UI expects
 *  - removes fields marked private (e.g. password hashes) so they can never leak in a response
 */
const { toISODate } = require('../../utils/dates');

module.exports = function toJSONPlugin(schema, { dateFields = [], hidden = [] } = {}) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      dateFields.forEach((f) => {
        if (f in ret) ret[f] = toISODate(ret[f]);
      });
      hidden.forEach((f) => delete ret[f]);
      return ret;
    },
  });
};
