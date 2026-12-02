import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function Analytics({ user }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setError('LOGIN_REQUIRED');
      return;
    }
    setError('');
    axios
      .get(`${API_BASE}/api/users/me/analytics`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setStats(res.data))
      .catch(() => setError('FAILED'));
  }, [user]);

  if (error === 'LOGIN_REQUIRED') {
    return (
      <div className="panel-box">
        <p className="muted-note">
          Sign in or click <strong>Demo Member Sign-In</strong> above, or go to <Link to="/login">Sign In</Link>.
        </p>
      </div>
    );
  }
  if (error === 'FAILED' || !stats) {
    return (
      <div className="panel-box">
        <p className="muted-note">{error ? 'Unable to load analytics.' : 'Loading analytics...'}</p>
      </div>
    );
  }

  const total = Math.max(1, stats.totalCompleted + stats.totalWatching + stats.totalPlan);
  const completedDeg = (stats.totalCompleted / total) * 360;
  const watchingDeg = (stats.totalWatching / total) * 360;

  return (
    <div className="analytics-wrap">
      <div className="panel-box">
        <h2>My Watch Analytics Dashboard</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="muted-note">Episodes Watched</span>
            <strong>{stats.totalEpisodesWatched}</strong>
          </div>
          <div className="stat-card">
            <span className="muted-note">Completed Series</span>
            <strong>{stats.totalCompleted}</strong>
          </div>
          <div className="stat-card">
            <span className="muted-note">Currently Watching</span>
            <strong>{stats.totalWatching}</strong>
          </div>
          <div className="stat-card">
            <span className="muted-note">Top Genre</span>
            <strong>{stats.topGenre}</strong>
          </div>
        </div>
      </div>

      <div className="stats-charts-row">
        <article className="panel-box">
          <h3>Status Split</h3>
          <div className="svg-ring-wrap">
            <div
              className="donut-ring"
              style={{
                background: `conic-gradient(#10b981 0deg ${completedDeg}deg, #0ea5e9 ${completedDeg}deg ${completedDeg + watchingDeg}deg, #64748b ${completedDeg + watchingDeg}deg 360deg)`,
              }}
            >
              <div className="donut-hole">{stats.totalTracked} Shows</div>
            </div>
          </div>
          <div className="legend-row">
            <span><i className="dot dot-green" />Completed ({stats.totalCompleted})</span>
            <span><i className="dot dot-sky" />Watching ({stats.totalWatching})</span>
            <span><i className="dot dot-slate" />Planned ({stats.totalPlan})</span>
          </div>
        </article>

        <article className="panel-box">
          <h3>Genre Distribution</h3>
          <div className="bar-list">
            {(stats.genreBreakdown || []).length === 0 ? (
              <p className="muted-note">Track shows to populate genre insights.</p>
            ) : (
              stats.genreBreakdown.map((item) => (
                <div key={item.genre} className="bar-row">
                  <span>{item.genre}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${Math.min(100, item.count * 28)}%` }}
                    />
                  </div>
                  <strong>{item.count}</strong>
                </div>
              ))
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
