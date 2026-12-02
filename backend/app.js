const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pino = require('pino');

const runtime = require('./config/runtime');
const { createSqliteStore } = require('./config/sqliteStore');
const buildAuthRouter = require('./routes/auth');
const buildShowsRouter = require('./routes/shows');
const buildUsersRouter = require('./routes/users');
const buildClubsRouter = require('./routes/clubs');
const buildRecsRouter = require('./routes/recs');

function createApp(customOpts = {}) {
  const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    base: { service: 'anime-tv-tracker' },
  });
  const dataDir = customOpts.dataDir || runtime.dataDir;
  const store = createSqliteStore(dataDir);
  const app = express();

  app.use(
    helmet({
      frameguard: { action: 'deny' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    })
  );

  const allowedOrigins = runtime.getCorsOrigins();
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: customOpts.rateLimitPerMin || runtime.rateLimitPerMin,
      standardHeaders: true,
      legacyHeaders: false,
      message: { msg: 'Too many requests, please retry later.' },
    })
  );

  app.use(express.json({ limit: '128kb' }));

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.info({
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'anime-tv-tracker', version: '1.0.0' }));
  app.get('/healthz', (_req, res) => res.json({ status: 'ok', service: 'anime-tv-tracker', version: '1.0.0' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'anime-tv-tracker', version: '1.0.0' }));
  app.get('/api/healthz', (_req, res) => res.json({ status: 'ok', service: 'anime-tv-tracker', version: '1.0.0' }));
  app.get('/api/readyz', (_req, res) => {
    const stats = store.getStats();
    res.json({ status: 'ready', database: 'sqlite-wal', ...stats });
  });
  app.get('/api/metrics', (_req, res) => {
    res.json({ service: 'anime-tv-tracker', version: '1.0.0', ...store.getStats() });
  });

  app.use('/api/auth', buildAuthRouter(store));
  app.use('/api/shows', buildShowsRouter(store, logger));
  app.use('/api/users', buildUsersRouter(store));
  app.use('/api/clubs', buildClubsRouter(store));
  app.use('/api/recs', buildRecsRouter(store, logger));

  const sameLevelDist = path.resolve(__dirname, 'frontend', 'dist');
  const monorepoDist = path.resolve(__dirname, '..', 'frontend', 'dist');
  const publicSpa = path.resolve(__dirname, 'public');
  const staticRoot = fs.existsSync(sameLevelDist)
    ? sameLevelDist
    : fs.existsSync(monorepoDist)
      ? monorepoDist
      : fs.existsSync(publicSpa)
        ? publicSpa
        : null;

  if (staticRoot) {
    app.use(express.static(staticRoot));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(staticRoot, 'index.html'));
    });
  }

  return { app, store, logger };
}

module.exports = { createApp };
