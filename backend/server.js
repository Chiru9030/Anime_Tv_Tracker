require('dotenv').config();
const runtime = require('./config/runtime');
const { createApp } = require('./app');
const { connectOptionalMongo } = require('./middleware/auth');

const { app, logger } = createApp();

connectOptionalMongo()
  .then((connected) => {
    if (connected) {
      logger.info('Connected optional MongoDB URI alongside SQLite WAL');
    }
  })
  .catch((err) => {
    logger.warn({ err: err.message }, 'Optional MongoDB unavailable; running cleanly on SQLite WAL');
  });

const server = app.listen(runtime.port, '0.0.0.0', () => {
  logger.info({ port: runtime.port }, 'Anime TV Tracker v1.0.0 listening');
});

function shutdown(signal) {
  logger.info({ signal }, 'Graceful shutdown initiated');
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
