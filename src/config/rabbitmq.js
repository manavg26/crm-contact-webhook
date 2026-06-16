const amqp = require('amqplib');

let connection = null;
let publishChannel = null;

const QUEUE = process.env.RABBITMQ_QUEUE || 'contact.notifications';

async function connect() {
  connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
  console.log('RabbitMQ connection established.');

  connection.on('error', (err) => {
    console.error('[RabbitMQ] Connection error:', err.message);
    connection = null;
    publishChannel = null;
  });

  connection.on('close', () => {
    console.warn('[RabbitMQ] Connection closed.');
    connection = null;
    publishChannel = null;
  });
}

async function getPublishChannel() {
  if (!connection) throw new Error('RabbitMQ not connected');
  if (!publishChannel) {
    publishChannel = await connection.createChannel();
    await publishChannel.assertQueue(QUEUE, { durable: true });
  }
  return publishChannel;
}

async function createConsumeChannel() {
  if (!connection) throw new Error('RabbitMQ not connected');
  const channel = await connection.createChannel();
  await channel.assertQueue(QUEUE, { durable: true });
  return channel;
}

module.exports = { connect, getPublishChannel, createConsumeChannel, QUEUE };
