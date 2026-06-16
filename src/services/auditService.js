const AuditLog = require('../models/AuditLog');

/**
 * Serialises a value to a string for storage in audit_logs.
 * JSON fields are stringified; primitives are coerced to string.
 */
function serialise(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * Computes which fields in `incoming` differ from `existing`.
 * Only fields present in `incoming` are considered (partial update semantics).
 *
 * @param {object} existing  - Current values from the DB record (plain object)
 * @param {object} incoming  - Subset of fields from the CRM payload
 * @returns {{ field: string, previousValue: string|null, newValue: string|null }[]}
 */
function diffFields(existing, incoming) {
  const changes = [];

  for (const [field, newVal] of Object.entries(incoming)) {
    const oldVal = existing[field] ?? null;
    const serialisedOld = serialise(oldVal);
    const serialisedNew = serialise(newVal);

    if (serialisedOld !== serialisedNew) {
      changes.push({
        field,
        previousValue: serialisedOld,
        newValue: serialisedNew,
      });
    }
  }

  return changes;
}

/**
 * Bulk-inserts one audit_log row per changed field.
 *
 * @param {object} opts
 * @param {string} opts.changedBy   - user_id from the payload
 * @param {string} opts.tableId     - PK of the user_contacts record
 * @param {{ field, previousValue, newValue }[]} opts.changes
 * @param {object} [opts.transaction]
 */
async function createLogs({ changedBy, tableId, changes, transaction }) {
  if (!changes.length) return;

  const rows = changes.map(({ field, previousValue, newValue }) => ({
    changed_by: changedBy,
    table_name: 'user_contacts',
    table_id: tableId,
    field,
    previous_value: previousValue,
    new_value: newValue,
  }));

  await AuditLog.bulkCreate(rows, { transaction });
}

module.exports = { diffFields, createLogs };
