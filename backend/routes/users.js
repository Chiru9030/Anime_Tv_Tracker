const express = require('express');
const { auth } = require('../middleware/auth');
const { watchlistSchema, validateBody } = require('../middleware/validate');

function buildUsersRouter(store) {
  const router = express.Router();

  router.get('/me/watchlist', auth, (req, res) => {
    return res.json({ entries: store.getUserWatchlistWithShows(req.user.id) });
  });

  router.post('/me/watchlist', auth, validateBody(watchlistSchema), (req, res) => {
    const saved = store.upsertWatchlist(req.user.id, req.body.showId, req.body);
    if (!saved) {
      return res.status(404).json({ msg: 'Show not found' });
    }
    return res.json({ msg: 'Watchlist updated successfully', entry: saved });
  });

  router.get('/me/analytics', auth, (req, res) => {
    const entries = store.getUserWatchlistWithShows(req.user.id);
    const totalCompleted = entries.filter((s) => s.status === 'Completed').length;
    const totalWatching = entries.filter((s) => s.status === 'Watching').length;
    const totalPlan = entries.filter((s) => s.status === 'Plan to Watch').length;
    const totalEpisodesWatched = entries.reduce((sum, s) => sum + Number(s.currentEpisode || 0), 0);

    const genreCounts = {};
    entries.forEach((s) => {
      (s.genres || []).forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });
    const genreBreakdown = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count]) => ({ genre, count }));

    return res.json({
      totalCompleted,
      totalWatching,
      totalPlan,
      totalTracked: entries.length,
      totalEpisodesWatched,
      topGenre: genreBreakdown[0]?.genre || 'None',
      genreBreakdown,
    });
  });

  return router;
}

module.exports = buildUsersRouter;
