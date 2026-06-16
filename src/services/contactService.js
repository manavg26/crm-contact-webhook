const { sequelize } = require('../config/db');
const UserContact = require('../models/UserContact');
const { diffFields, createLogs } = require('./auditService');
const { publish } = require('./notificationService');

/**
 * Updatable fields on user_contacts that can arrive in the CRM payload.
 */
const CONTACT_FIELDS = [
  'name',
  'primary_email',
  'primary_mobile',
  'phones',
  'emails',
  'addresses',
  'permanent_address',
];

/**
 * Handles an incoming CRM webhook payload:
 *  1. Find or create the contact record.
 *  2. Diff the incoming fields against the current DB state.
 *  3. If no changes → return { noChanges: true }.
 *  4. Persist the update + audit logs inside a transaction.
 *  5. After a successful commit, queue a notification.
 *
 * @param {object} payload - Validated webhook body
 * @param {string} payload.user_contact_id
 * @param {string} payload.user_id
 * @param {object} payload.contact
 * @returns {{ noChanges: true } | { contact: UserContact, changedFields: string[] }}
 */
async function upsertContact({ user_contact_id, user_id, contact }) {
  // 1. Find existing record (or prepare a new one).
  let record = await UserContact.findByPk(user_contact_id);
  const isNew = !record;

  if (isNew) {
    record = UserContact.build({ id: user_contact_id, user_id });
  }

  // Build a plain object of current values for only the fields present in the payload.
  const incomingFields = {};
  for (const field of CONTACT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(contact, field)) {
      incomingFields[field] = contact[field];
    }
  }

  const existingValues = isNew
    ? Object.fromEntries(Object.keys(incomingFields).map((f) => [f, null]))
    : Object.fromEntries(Object.keys(incomingFields).map((f) => [f, record[f] ?? null]));

  // 2. Compute field-level diff.
  const changes = diffFields(existingValues, incomingFields);

  // 3. Early exit when nothing has changed.
  if (changes.length === 0) {
    return { noChanges: true };
  }

  // 4. Persist update + audit logs atomically.
  await sequelize.transaction(async (t) => {
    Object.assign(record, incomingFields);
    if (isNew) {
      record.user_id = user_id;
    }
    await record.save({ transaction: t });

    await createLogs({
      changedBy: user_id,
      tableId: record.id,
      changes,
      transaction: t,
    });
  });

  // 5. Notify after a successful DB commit.
  const changedFields = changes.map((c) => c.field);
  await publish({ userId: user_id, userContactId: record.id, changedFields });

  return { contact: record, changedFields };
}

module.exports = { upsertContact };
