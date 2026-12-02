const express = require('express');
const { auth, optionalAuth, adminOnly } = require('../middleware/auth');
const { showCreateSchema, reviewSchema, validateBody } = require('../middleware/validate');

function buildShowsRouter(store, logger) {
  const router = express.Router();

  router.get('/', optionalAuth, (req, res) => {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : '';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const userId = req.user ? req.user.id : null;
    return res.json(store.listShows({ genre, q, userId }));
  });

  router.get('/jikan/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      return res.status(400).json({ msg: 'Query q must be at least 2 characters' });
    }
    try {
      const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=4`;
      const upstream = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!upstream.ok) {
        throw new Error(`Jikan status ${upstream.status}`);
      }
      const data = await upstream.json();
      const imported = (data.data || []).map((item) =>
        store.createOrUpsertShow({
          _id: `jikan-${item.mal_id}`,
          title: item.title,
          type: 'anime',
          totalEpisodes: item.episodes || 12,
          genres: (item.genres || []).map((g) => g.name).slice(0, 4).length
            ? (item.genres || []).map((g) => g.name).slice(0, 4)
            : ['Action'],
          year: item.year || 2023,
          description: (item.synopsis || 'Imported from MyAnimeList via Jikan API.').slice(0, 400),
          posterUrl: item.images?.jpg?.image_url || '',
          averageRating: Number(item.score || 8.0),
        })
      );
      return res.json({ source: 'jikan-v4', results: imported });
    } catch (err) {
      logger.warn({ err: err.message }, 'Jikan search unavailable; serving local catalog matches');
      const fallback = store.listShows({ q });
      return res.json({ source: 'local-catalog', results: fallback });
    }
  });

  router.get('/:id', optionalAuth, (req, res) => {
    const userId = req.user ? req.user.id : null;
    const show = store.getShowById(req.params.id, userId);
    if (!show) {
      return res.status(404).json({ msg: 'Show not found' });
    }
    return res.json(show);
  });

  router.post('/', auth, adminOnly, validateBody(showCreateSchema), (req, res) => {
    const created = store.createOrUpsertShow(req.body);
    return res.status(201).json(created);
  });

  router.post('/:id/review', auth, validateBody(reviewSchema), (req, res) => {
    const updated = store.addReview(req.params.id, req.user.id, req.user.name || 'Member', req.body);
    if (!updated) {
      return res.status(404).json({ msg: 'Show not found' });
    }
    return res.status(201).json(updated);
  });

  return router;
}

module.exports = buildShowsRouter;
