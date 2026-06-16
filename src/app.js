const express = require('express');
const webhookRouter = require('./routes/webhook');

const app = express();

app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/webhook', webhookRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ status: 'error', message: 'Route not found' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[App] Unhandled error:', err);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
});

module.exports = app;
