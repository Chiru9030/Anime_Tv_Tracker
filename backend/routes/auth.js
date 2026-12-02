const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/runtime');
const { registerSchema, loginSchema, validateBody } = require('../middleware/validate');

function buildAuthRouter(store) {
  const router = express.Router();

  router.post('/register', validateBody(registerSchema), async (req, res) => {
    const { name, email, password } = req.body;
    if (store.findUserByEmail(email)) {
      return res.status(409).json({ msg: 'User already exists' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const created = store.createUser({ name, email, passwordHash, role: 'user' });
    const token = jwt.sign({ id: created.id, name: created.name, role: created.role }, getJwtSecret(), {
      expiresIn: '24h',
    });
    return res.status(201).json({
      token,
      user: { id: created.id, name: created.name, email: created.email, role: created.role },
    });
  });

  router.post('/login', validateBody(loginSchema), async (req, res) => {
    const { email, password } = req.body;
    const user = store.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, getJwtSecret(), {
      expiresIn: '24h',
    });
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  router.post('/demo', (_req, res) => {
    const user = store.findUserById('user-demo-member');
    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, getJwtSecret(), {
      expiresIn: '24h',
    });
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  return router;
}

module.exports = buildAuthRouter;
