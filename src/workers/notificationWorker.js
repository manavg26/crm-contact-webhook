const { createConsumeChannel, QUEUE } = require('../config/rabbitmq');

/**
 * Starts the notification consumer.
 * Each message from the queue is acknowledged and logged to console.
 * On parse errors the message is nack-ed without requeue to avoid poison loops.
 */
async function startWorker() {
  const channel = await createConsumeChannel();

  // Process one message at a time.
  channel.prefetch(1);

  console.log(`[NotificationWorker] Listening on queue: ${QUEUE}`);

  channel.consume(QUEUE, (msg) => {
    if (!msg) return;

    let payload;
    try {
      payload = JSON.parse(msg.content.toString());
    } catch (err) {
      console.error('[NotificationWorker] Failed to parse message, discarding:', err.message);
      channel.nack(msg, false, false);
      return;
    }

    const { event, userId, userContactId, changedFields, occurredAt } = payload;

    console.log(
      `[NotificationWorker] Notification received — event: ${event} | ` +
        `user: ${userId} | contact: ${userContactId} | ` +
        `fields changed: [${changedFields.join(', ')}] | at: ${occurredAt}`
    );

    // TODO: replace console.log with actual delivery (email, SMS, push, etc.)

    channel.ack(msg);
  });
}

module.exports = { startWorker };
