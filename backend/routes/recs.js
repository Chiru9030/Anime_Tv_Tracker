const express = require('express');
const { auth } = require('../middleware/auth');
const { geminiApiKey } = require('../config/runtime');

function buildRecsRouter(store, logger) {
  const router = express.Router();

  router.get('/', auth, async (req, res) => {
    const watchlist = store.getUserWatchlistWithShows(req.user.id);
    const watchedIds = new Set(watchlist.map((w) => w._id));
    const prefCounts = {};
    watchlist.forEach((s) => {
      (s.genres || []).forEach((g) => {
        prefCounts[g] = (prefCounts[g] || 0) + 1;
      });
    });

    const candidates = store.listShows().filter((s) => !watchedIds.has(s._id));
    const ranked = candidates
      .map((show) => {
        const genreOverlap = (show.genres || []).reduce((acc, g) => acc + (prefCounts[g] || 0), 0);
        const matchScore = Math.min(99, Math.round(70 + genreOverlap * 8 + Number(show.averageRating || 8)));
        return { ...show, matchScore };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    let reasoning = 'Ranked by genre cosine overlap against your completed/watching history.';
    if (geminiApiKey && ranked.length) {
      try {
        const prompt = `In two concise sentences explain why a viewer who liked genres (${Object.keys(prefCounts).join(', ') || 'Sci-Fi'}) would enjoy ${ranked.map((r) => r.title).join(', ')}.`;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(5000),
        });
        if (resp.ok) {
          const payload = await resp.json();
          const txt = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt) reasoning = txt.trim();
        }
      } catch (err) {
        logger.warn({ err: err.message }, 'Gemini recommendation explainer unavailable');
      }
    }

    return res.json({ engine: geminiApiKey ? 'hybrid-gemini' : 'genre-affinity', reasoning, recommendations: ranked });
  });

  return router;
}

module.exports = buildRecsRouter;
