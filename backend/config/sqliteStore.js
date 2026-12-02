const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const SEEDED_CATALOG = [
  {
    id: 'show-fma-brotherhood',
    title: 'Fullmetal Alchemist: Brotherhood',
    type: 'anime',
    totalEpisodes: 64,
    genres: ['Action', 'Adventure', 'Fantasy'],
    year: 2009,
    description: 'Two brothers search for the Philosopher Stone to restore their bodies after a forbidden alchemy ritual.',
    posterUrl: '',
    tags: ['alchemy', 'military', 'classic'],
    averageRating: 9.4,
  },
  {
    id: 'show-death-note',
    title: 'Death Note',
    type: 'anime',
    totalEpisodes: 37,
    genres: ['Mystery', 'Supernatural', 'Thriller'],
    year: 2006,
    description: 'A high school prodigy discovers a supernatural notebook that ends the life of anyone whose name is written inside.',
    posterUrl: '',
    tags: ['psychological', 'detective'],
    averageRating: 9.1,
  },
  {
    id: 'show-steins-gate',
    title: 'Steins;Gate',
    type: 'anime',
    totalEpisodes: 24,
    genres: ['Sci-Fi', 'Thriller', 'Drama'],
    year: 2011,
    description: 'An eccentric lab founder accidentally builds a microwave capable of sending text messages into the past.',
    posterUrl: '',
    tags: ['time-travel', 'physics'],
    averageRating: 9.2,
  },
  {
    id: 'show-one-punch-man',
    title: 'One Punch Man',
    type: 'anime',
    totalEpisodes: 24,
    genres: ['Action', 'Comedy', 'Sci-Fi'],
    year: 2015,
    description: 'Saitama defeats any adversary with a single punch while searching for a worthy opponent.',
    posterUrl: '',
    tags: ['superhero', 'satire'],
    averageRating: 8.7,
  },
  {
    id: 'show-attack-on-titan',
    title: 'Attack on Titan',
    type: 'anime',
    totalEpisodes: 87,
    genres: ['Action', 'Drama', 'Fantasy'],
    year: 2013,
    description: 'Walled cities defend humanity against colossal titans while uncovering deeper geopolitical truths.',
    posterUrl: '',
    tags: ['survival', 'dark-fantasy'],
    averageRating: 9.0,
  },
  {
    id: 'show-stranger-things',
    title: 'Stranger Things',
    type: 'tv',
    totalEpisodes: 34,
    genres: ['Sci-Fi', 'Drama', 'Mystery'],
    year: 2016,
    description: 'Kids in 1980s Hawkins uncover classified experiments opening a rift into an alternate dimension.',
    posterUrl: '',
    tags: ['80s', 'supernatural'],
    averageRating: 8.6,
  },
];

function createSqliteStore(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'anime_tracker.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      preferences_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shows (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'anime',
      total_episodes INTEGER NOT NULL DEFAULT 0,
      genres_json TEXT NOT NULL DEFAULT '[]',
      year INTEGER NOT NULL DEFAULT 2020,
      tags_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      poster_url TEXT NOT NULL DEFAULT '',
      average_rating REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS watchlist_entries (
      user_id TEXT NOT NULL,
      show_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Plan to Watch',
      current_episode INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, show_id)
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      show_id TEXT NOT NULL,
      rating INTEGER NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS clubs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      members_json TEXT NOT NULL DEFAULT '[]',
      posts_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  const showCount = db.prepare('SELECT COUNT(*) AS cnt FROM shows').get().cnt;
  if (showCount === 0) {
    const insertShow = db.prepare(`
      INSERT INTO shows (id, title, type, total_episodes, genres_json, year, tags_json, description, poster_url, average_rating, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of SEEDED_CATALOG) {
      insertShow.run(
        s.id,
        s.title,
        s.type,
        s.totalEpisodes,
        JSON.stringify(s.genres),
        s.year,
        JSON.stringify(s.tags),
        s.description,
        s.posterUrl,
        s.averageRating,
        now
      );
    }
  }

  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount === 0) {
    const demoHash = bcrypt.hashSync('AnimeTrackerDemo!2026', 10);
    db.prepare(
      'INSERT INTO users (id, name, email, password, role, preferences_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('user-demo-member', 'Demo Anime Member', 'demo@animetracker.local', demoHash, 'user', JSON.stringify(['Sci-Fi', 'Thriller']), now);

    db.prepare(
      'INSERT INTO watchlist_entries (user_id, show_id, status, current_episode, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run('user-demo-member', 'show-fma-brotherhood', 'Completed', 64, now);
    db.prepare(
      'INSERT INTO watchlist_entries (user_id, show_id, status, current_episode, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run('user-demo-member', 'show-steins-gate', 'Watching', 16, now);
  }

  const clubCount = db.prepare('SELECT COUNT(*) AS cnt FROM clubs').get().cnt;
  if (clubCount === 0) {
    db.prepare('INSERT INTO clubs (id, name, description, members_json, posts_json, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      'club-sci-fi-Chronicles',
      'Sci-Fi & Time-Loop Analysts',
      'Deep dives into Steins;Gate, psychological mysteries, and seasonal releases with spoiler tags.',
      JSON.stringify(['user-demo-member']),
      JSON.stringify([
        {
          id: 'post-seed-1',
          user: 'user-demo-member',
          authorName: 'Demo Anime Member',
          text: 'Rewatching Steins;Gate episode 12 — the sound design shift is masterclass foreshadowing.',
          spoilers: true,
          createdAt: now,
        },
      ]),
      now
    );
  }

  function hydrateShow(row, userId = null) {
    if (!row) return null;
    const revs = db
      .prepare('SELECT id, user_id AS user, author_name AS authorName, rating, text, created_at AS createdAt FROM reviews WHERE show_id = ? ORDER BY created_at DESC')
      .all(row.id);
    let userProgress = { status: 'Plan to Watch', currentEpisode: 0 };
    if (userId) {
      const w = db.prepare('SELECT status, current_episode FROM watchlist_entries WHERE user_id = ? AND show_id = ?').get(userId, row.id);
      if (w) {
        userProgress = { status: w.status, currentEpisode: w.current_episode };
      }
    }
    return {
      _id: row.id,
      title: row.title,
      type: row.type,
      totalEpisodes: row.total_episodes,
      currentEpisode: userProgress.currentEpisode,
      status: userProgress.status,
      genres: JSON.parse(row.genres_json || '[]'),
      year: row.year,
      tags: JSON.parse(row.tags_json || '[]'),
      description: row.description,
      posterUrl: row.poster_url,
      averageRating: Number(row.average_rating || 0),
      reviews: revs,
    };
  }

  return {
    dbPath,
    findUserByEmail(email) {
      return db.prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
    },
    findUserById(id) {
      return db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
    },
    createUser({ name, email, passwordHash, role = 'user' }) {
      const id = `user-${crypto.randomUUID().slice(0, 12)}`;
      const ts = new Date().toISOString();
      db.prepare(
        'INSERT INTO users (id, name, email, password, role, preferences_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, name, email, passwordHash, role, '[]', ts);
      return this.findUserById(id);
    },
    listShows({ genre = '', q = '', userId = null } = {}) {
      const rows = db.prepare('SELECT * FROM shows ORDER BY average_rating DESC, year DESC').all();
      return rows
        .map((r) => hydrateShow(r, userId))
        .filter((s) => {
          const okGenre = !genre || s.genres.some((g) => g.toLowerCase() === genre.toLowerCase());
          const okQ =
            !q ||
            s.title.toLowerCase().includes(q.toLowerCase()) ||
            s.description.toLowerCase().includes(q.toLowerCase());
          return okGenre && okQ;
        });
    },
    getShowById(id, userId = null) {
      const row = db.prepare('SELECT * FROM shows WHERE id = ?').get(id);
      return hydrateShow(row, userId);
    },
    createOrUpsertShow(payload) {
      const id = payload._id || `show-${crypto.randomUUID().slice(0, 10)}`;
      const ts = new Date().toISOString();
      db.prepare(`
        INSERT INTO shows (id, title, type, total_episodes, genres_json, year, tags_json, description, poster_url, average_rating, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          total_episodes = excluded.total_episodes,
          genres_json = excluded.genres_json,
          description = excluded.description
      `).run(
        id,
        payload.title,
        payload.type || 'anime',
        Number(payload.totalEpisodes || 12),
        JSON.stringify(payload.genres || ['Action']),
        Number(payload.year || 2024),
        JSON.stringify(payload.tags || []),
        payload.description || '',
        payload.posterUrl || '',
        Number(payload.averageRating || 8.0),
        ts
      );
      return this.getShowById(id);
    },
    addReview(showId, userId, authorName, { rating, text }) {
      const existing = db.prepare('SELECT * FROM shows WHERE id = ?').get(showId);
      if (!existing) return null;
      const revId = `rev-${crypto.randomUUID().slice(0, 10)}`;
      const ts = new Date().toISOString();
      db.prepare(
        'INSERT INTO reviews (id, user_id, author_name, show_id, rating, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(revId, userId, authorName, showId, Number(rating), text, ts);

      const agg = db.prepare('SELECT AVG(rating) AS avg_rating FROM reviews WHERE show_id = ?').get(showId);
      const avg = Number((agg?.avg_rating || existing.average_rating).toFixed(2));
      db.prepare('UPDATE shows SET average_rating = ? WHERE id = ?').run(avg, showId);
      return this.getShowById(showId, userId);
    },
    upsertWatchlist(userId, showId, { status, currentEpisode }) {
      const show = db.prepare('SELECT id, total_episodes FROM shows WHERE id = ?').get(showId);
      if (!show) return null;
      const boundedEp = Math.max(0, Math.min(Number(currentEpisode ?? 0), show.total_episodes || 9999));
      const ts = new Date().toISOString();
      db.prepare(`
        INSERT INTO watchlist_entries (user_id, show_id, status, current_episode, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id, show_id) DO UPDATE SET
          status = excluded.status,
          current_episode = excluded.current_episode,
          updated_at = excluded.updated_at
      `).run(userId, showId, status, boundedEp, ts);
      return { showId, status, currentEpisode: boundedEp, updatedAt: ts };
    },
    getUserWatchlistWithShows(userId) {
      const rows = db
        .prepare(
          `
          SELECT s.*, w.status AS w_status, w.current_episode AS w_ep
          FROM watchlist_entries w
          JOIN shows s ON s.id = w.show_id
          WHERE w.user_id = ?
        `
        )
        .all(userId);
      return rows.map((r) => ({
        _id: r.id,
        title: r.title,
        type: r.type,
        totalEpisodes: r.total_episodes,
        genres: JSON.parse(r.genres_json || '[]'),
        year: r.year,
        averageRating: Number(r.average_rating || 0),
        status: r.w_status,
        currentEpisode: r.w_ep,
      }));
    },
    listClubs() {
      const rows = db.prepare('SELECT * FROM clubs ORDER BY created_at DESC').all();
      return rows.map((c) => ({
        _id: c.id,
        name: c.name,
        description: c.description,
        members: JSON.parse(c.members_json || '[]'),
        posts: JSON.parse(c.posts_json || '[]'),
        createdAt: c.created_at,
      }));
    },
    createClub(userId, { name, description }) {
      const id = `club-${crypto.randomUUID().slice(0, 10)}`;
      const ts = new Date().toISOString();
      db.prepare(
        'INSERT INTO clubs (id, name, description, members_json, posts_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, name, description || '', JSON.stringify([userId]), '[]', ts);
      return this.listClubs().find((c) => c._id === id);
    },
    joinClub(clubId, userId) {
      const row = db.prepare('SELECT * FROM clubs WHERE id = ?').get(clubId);
      if (!row) return null;
      const members = JSON.parse(row.members_json || '[]');
      if (!members.includes(userId)) {
        members.push(userId);
        db.prepare('UPDATE clubs SET members_json = ? WHERE id = ?').run(JSON.stringify(members), clubId);
      }
      return this.listClubs().find((c) => c._id === clubId);
    },
    postToClub(clubId, userId, authorName, { text, spoilers = false }) {
      const row = db.prepare('SELECT * FROM clubs WHERE id = ?').get(clubId);
      if (!row) return { error: 'NOT_FOUND' };
      const members = JSON.parse(row.members_json || '[]');
      if (!members.includes(userId)) return { error: 'FORBIDDEN' };
      const posts = JSON.parse(row.posts_json || '[]');
      const post = {
        id: `post-${crypto.randomUUID().slice(0, 8)}`,
        user: userId,
        authorName,
        text,
        spoilers: Boolean(spoilers),
        createdAt: new Date().toISOString(),
      };
      posts.unshift(post);
      db.prepare('UPDATE clubs SET posts_json = ? WHERE id = ?').run(JSON.stringify(posts), clubId);
      return { club: this.listClubs().find((c) => c._id === clubId), post };
    },
    getStats() {
      const shows = db.prepare('SELECT COUNT(*) AS cnt FROM shows').get().cnt;
      const users = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
      const reviews = db.prepare('SELECT COUNT(*) AS cnt FROM reviews').get().cnt;
      const clubs = db.prepare('SELECT COUNT(*) AS cnt FROM clubs').get().cnt;
      return { shows, users, reviews, clubs };
    },
  };
}

module.exports = { createSqliteStore };
