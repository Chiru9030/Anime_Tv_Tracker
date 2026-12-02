const mongoose = require('mongoose');
const { getJwtSecret, mongoUri } = require('../config/runtime');
const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.header('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ msg: 'Bearer authentication token required' });
  }
  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch (err) {
    return res.status(401).json({ msg: 'Invalid or expired authentication token' });
  }
}

function optionalAuth(req, _res, next) {
  const header = req.header('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      req.user = jwt.verify(token, getJwtSecret());
    } catch (_err) {
      req.user = null;
    }
  }
  next();
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ msg: 'Admin access required' });
  }
  return next();
}

async function connectOptionalMongo() {
  if (!mongoUri || mongoUri.includes('xxxxx')) {
    return false;
  }
  await mongoose.connect(mongoUri);
  return true;
}

module.exports = { auth, optionalAuth, adminOnly, connectOptionalMongo };
