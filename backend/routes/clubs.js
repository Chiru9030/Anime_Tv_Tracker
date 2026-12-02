const express = require('express');
const { auth } = require('../middleware/auth');
const { clubCreateSchema, clubPostSchema, validateBody } = require('../middleware/validate');

function buildClubsRouter(store) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    return res.json(store.listClubs());
  });

  router.post('/', auth, validateBody(clubCreateSchema), (req, res) => {
    const created = store.createClub(req.user.id, req.body);
    return res.status(201).json(created);
  });

  router.post('/:id/join', auth, (req, res) => {
    const club = store.joinClub(req.params.id, req.user.id);
    if (!club) {
      return res.status(404).json({ msg: 'Club not found' });
    }
    return res.json({ msg: 'Joined club successfully', club });
  });

  router.post('/:id/post', auth, validateBody(clubPostSchema), (req, res) => {
    const result = store.postToClub(req.params.id, req.user.id, req.user.name || 'Member', req.body);
    if (result.error === 'NOT_FOUND') {
      return res.status(404).json({ msg: 'Club not found' });
    }
    if (result.error === 'FORBIDDEN') {
      return res.status(403).json({ msg: 'Join club before posting discussions' });
    }
    return res.status(201).json({ msg: 'Posted successfully', club: result.club, post: result.post });
  });

  return router;
}

module.exports = buildClubsRouter;
