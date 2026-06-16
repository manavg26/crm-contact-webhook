require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');
const { connect: connectRabbitMQ } = require('./config/rabbitmq');
const { startWorker } = require('./workers/notificationWorker');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    await connectDB();
    await connectRabbitMQ();
    await startWorker();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();
