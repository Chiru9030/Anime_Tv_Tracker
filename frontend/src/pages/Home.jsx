import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function ShowPosterTile({ title, type, year, averageRating, posterUrl }) {
  const palette = type === 'tv' ? '#0ea5e9' : '#f43f5e';
  if (posterUrl) {
    return <img src={posterUrl} alt={title} className="poster-img" />;
  }
  return (
    <div className="poster-fallback" style={{ borderBottomColor: palette }}>
      <span className="poster-type">{type.toUpperCase()} &bull; {year}</span>
      <span className="poster-initials">{title.slice(0, 2).toUpperCase()}</span>
      <span className="poster-score">&#9733; {Number(averageRating || 8.0).toFixed(1)}</span>
    </div>
  );
}

export default function Home({ user, onFlash }) {
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [jikanQuery, setJikanQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const location = useLocation();

  const loadShows = () => {
    setLoading(true);
    const params = new URLSearchParams(location.search);
    const genre = params.get('genre');
    const url = genre ? `${API_BASE}/api/shows?genre=${encodeURIComponent(genre)}` : `${API_BASE}/api/shows`;
    const token = sessionStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios
      .get(url, { headers })
      .then((res) => {
        setShows(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setShows([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadShows();
  }, [location.search, user]);

  const handleJikanImport = async (e) => {
    e.preventDefault();
    if (!jikanQuery.trim()) return;
    setSyncing(true);
    try {
      const res = await axios.get(`${API_BASE}/api/shows/jikan/search?q=${encodeURIComponent(jikanQuery.trim())}`);
      onFlash(`Synced ${(res.data.results || []).length} series via ${res.data.source}`);
      setJikanQuery('');
      loadShows();
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Catalog sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const visibleShows = shows.filter((s) =>
    !searchQuery.trim()
      ? true
      : s.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        (s.genres || []).some((g) => g.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  );

  return (
    <div className="content-container">
      <div className="catalog-header">
        <div>
          <h2>Explore Anime &amp; TV Series</h2>
          <p className="muted-note">Track episodes, review series ratings, and sync metadata from MyAnimeList / Jikan v4.</p>
        </div>
        <div className="catalog-tools">
          <input
            id="catalogSearch"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter catalog..."
          />
          <form onSubmit={handleJikanImport} className="inline-form">
            <input
              type="text"
              value={jikanQuery}
              onChange={(e) => setJikanQuery(e.target.value)}
              placeholder="Import from Jikan API..."
            />
            <button type="submit" className="btn btn-rose" disabled={syncing}>
              {syncing ? 'Syncing...' : 'Discover'}
            </button>
          </form>
        </div>
      </div>

      {loading ? (
        <p className="muted-note">Loading catalog telemetry...</p>
      ) : visibleShows.length === 0 ? (
        <p className="muted-note">No shows matched the active filter.</p>
      ) : (
        <div className="grid">
          {visibleShows.map((show) => (
            <article className="card" key={show._id}>
              <ShowPosterTile
                title={show.title}
                type={show.type}
                year={show.year}
                averageRating={show.averageRating}
                posterUrl={show.posterUrl}
              />
              <div className="card-body">
                <h3>{show.title}</h3>
                <p className="card-meta">{(show.genres || []).join(', ')}</p>
                <div className="card-footer">
                  <span className="ep-pill">
                    {show.currentEpisode || 0} / {show.totalEpisodes} ep
                  </span>
                  <Link to={`/show/${show._id}`} className="details-link">
                    Open &rarr;
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
