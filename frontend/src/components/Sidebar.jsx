import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function Sidebar({ user }) {
  const genres = ['Action', 'Sci-Fi', 'Thriller', 'Mystery', 'Fantasy', 'Comedy', 'Drama'];
  const [recs, setRecs] = useState([]);
  const [reasoning, setReasoning] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      setRecs([]);
      return;
    }
    axios
      .get(`${API_BASE}/api/recs`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setRecs(res.data.recommendations || []);
        setReasoning(res.data.reasoning || '');
      })
      .catch(() => {
        setRecs([]);
      });
  }, [user]);

  return (
    <div className="sidebar-panel">
      <h3>Browse Genres</h3>
      <div className="genre-grid">
        <Link to="/" className="genre-chip">
          All Shows
        </Link>
        {genres.map((genre) => (
          <Link to={`/?genre=${encodeURIComponent(genre)}`} key={genre} className="genre-chip">
            {genre}
          </Link>
        ))}
      </div>

      <h3>Recommended Picks</h3>
      {!user ? (
        <p className="muted-note">Sign in with Demo Member to unlock personalized genre-affinity picks.</p>
      ) : recs.length === 0 ? (
        <p className="muted-note">Update your watchlist to generate tailored recommendations.</p>
      ) : (
        <div className="rec-stack">
          <p className="muted-note">{reasoning}</p>
          {recs.slice(0, 3).map((rec) => (
            <Link to={`/show/${rec._id}`} key={rec._id} className="rec-item">
              <strong>{rec.title}</strong>
              <span className="match-pill">{rec.matchScore}% match</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
