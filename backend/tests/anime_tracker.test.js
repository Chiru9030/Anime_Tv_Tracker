const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../app');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'anime-tracker-test-'));
}

async function startServer(dataDir) {
  const { app } = createApp({ dataDir, rateLimitPerMin: 500 });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

test('healthz, security headers, and seeded catalog work cleanly', async () => {
  const dataDir = makeTempDir();
  const { server, baseUrl } = await startServer(dataDir);
  try {
    const health = await fetch(`${baseUrl}/api/healthz`);
    assert.equal(health.status, 200);
    const body = await health.json();
    assert.equal(body.status, 'ok');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-frame-options'), 'DENY');

    const ready = await fetch(`${baseUrl}/api/readyz`);
    const readyBody = await ready.json();
    assert.equal(readyBody.status, 'ready');
    assert.ok(readyBody.shows >= 6);

    const shows = await fetch(`${baseUrl}/api/shows`);
    const list = await shows.json();
    assert.ok(Array.isArray(list) && list.length >= 6);
  } finally {
    server.close();
  }
});

test('auth, validation, watchlist persistence, reviews, and clubs work end-to-end', async () => {
  const dataDir = makeTempDir();
  let { server, baseUrl } = await startServer(dataDir);
  let token = '';
  let showId = '';

  try {
    // Reject unauthenticated analytics access
    const unauth = await fetch(`${baseUrl}/api/users/me/analytics`);
    assert.equal(unauth.status, 401);

    // Register a new user
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Otaku Tester',
        email: 'tester@animetracker.local',
        password: 'StrongPassword!123',
      }),
    });
    assert.equal(reg.status, 201);
    const regData = await reg.json();
    token = regData.token;
    assert.ok(token.length > 20);

    // Fetch shows
    const shows = await (await fetch(`${baseUrl}/api/shows`)).json();
    showId = shows[0]._id;

    // Invalid review rating rejected by Zod
    const badRev = await fetch(`${baseUrl}/api/shows/${showId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rating: 99, text: 'Invalid scale' }),
    });
    assert.equal(badRev.status, 400);

    // Update watchlist progress
    const wl = await fetch(`${baseUrl}/api/users/me/watchlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ showId, status: 'Watching', currentEpisode: 12 }),
    });
    assert.equal(wl.status, 200);

    // Post valid review
    const rev = await fetch(`${baseUrl}/api/shows/${showId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rating: 10, text: 'Outstanding animation and pacing.' }),
    });
    assert.equal(rev.status, 201);
    const revData = await rev.json();
    assert.equal(revData.reviews.length, 1);

    // Create club & post spoiler discussion
    const club = await (
      await fetch(`${baseUrl}/api/clubs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'Cyberpunk Club', description: 'Weekly watch club' }),
      })
    ).json();
    const postRes = await fetch(`${baseUrl}/api/clubs/${club._id}/post`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: 'Twist ending discussion!', spoilers: true }),
    });
    assert.equal(postRes.status, 201);
  } finally {
    server.close();
  }

  // Reboot server over same SQLite WAL dir and confirm watchlist persisted
  const rebooted = await startServer(dataDir);
  server = rebooted.server;
  baseUrl = rebooted.baseUrl;
  try {
    const login = await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'tester@animetracker.local', password: 'StrongPassword!123' }),
      })
    ).json();
    const analytics = await (
      await fetch(`${baseUrl}/api/users/me/analytics`, {
        headers: { Authorization: `Bearer ${login.token}` },
      })
    ).json();
    assert.equal(analytics.totalWatching, 1);
    assert.equal(analytics.totalEpisodesWatched, 12);

    const recs = await (
      await fetch(`${baseUrl}/api/recs`, {
        headers: { Authorization: `Bearer ${login.token}` },
      })
    ).json();
    assert.ok(recs.recommendations.length >= 1);
  } finally {
    server.close();
  }
});
