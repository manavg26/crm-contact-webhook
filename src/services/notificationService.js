const { getPublishChannel, QUEUE } = require('../config/rabbitmq');

/**
 * Publishes a contact-updated notification to the RabbitMQ queue.
 * Failures are logged as warnings but do NOT propagate — notifications
 * are best-effort and must never block a successful webhook response.
 *
 * @param {object} opts
 * @param {string} opts.userId          - Owner of the contact
 * @param {string} opts.userContactId   - ID of the updated contact record
 * @param {string[]} opts.changedFields - Names of fields that were updated
 */
async function publish({ userId, userContactId, changedFields }) {
  const message = {
    event: 'contact.updated',
    userId,
    userContactId,
    changedFields,
    occurredAt: new Date().toISOString(),
  };

  try {
    const channel = await getPublishChannel();
    channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(message)), {
      persistent: true,
      contentType: 'application/json',
    });
    console.log(`[NotificationService] Message queued for user ${userId}, contact ${userContactId}`);
  } catch (err) {
    console.warn('[NotificationService] Failed to publish notification:', err.message);
  }
}

module.exports = { publish };
