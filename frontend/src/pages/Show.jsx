import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function Show({ user, onFlash }) {
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [rating, setRating] = useState(9);
  const [reviewText, setReviewText] = useState('');
  const [statusVal, setStatusVal] = useState('Watching');
  const [epVal, setEpVal] = useState(0);

  const loadShow = () => {
    const token = sessionStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    axios
      .get(`${API_BASE}/api/shows/${id}`, { headers })
      .then((res) => {
        setShow(res.data);
        setStatusVal(res.data.status || 'Watching');
        setEpVal(res.data.currentEpisode || 0);
      })
      .catch(() => setShow(null));
  };

  useEffect(() => {
    loadShow();
  }, [id, user]);

  const saveWatchlist = async (nextStatus, nextEp) => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      onFlash('Sign in first to update your watchlist.');
      return;
    }
    try {
      await axios.post(
        `${API_BASE}/api/users/me/watchlist`,
        { showId: id, status: nextStatus, currentEpisode: nextEp },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStatusVal(nextStatus);
      setEpVal(nextEp);
      onFlash(`Saved progress: ${nextStatus} (Ep ${nextEp})`);
      loadShow();
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Failed to save progress');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem('token');
    if (!token) {
      onFlash('Sign in first to post a review.');
      return;
    }
    try {
      const res = await axios.post(
        `${API_BASE}/api/shows/${id}/review`,
        { rating: Number(rating), text: reviewText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShow(res.data);
      setReviewText('');
      onFlash('Review saved and rating updated.');
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Failed to submit review');
    }
  };

  if (!show) {
    return (
      <div className="panel-box">
        <p>Loading series metadata...</p>
      </div>
    );
  }

  const total = Math.max(1, Number(show.totalEpisodes || 1));
  const progressPercent = Math.min(100, (Number(epVal) / total) * 100);

  return (
    <div className="show-detail">
      <div className="panel-box">
        <div className="detail-head">
          <div>
            <h2>{show.title} ({show.year})</h2>
            <p className="muted-note">{show.type.toUpperCase()} &bull; {(show.genres || []).join(', ')}</p>
          </div>
          <span className="rating-badge">&#9733; {Number(show.averageRating || 0).toFixed(1)} / 10</span>
        </div>

        <p className="detail-desc">{show.description}</p>

        <div className="progress-panel">
          <div className="progress-head">
            <strong>Episode Progress: {epVal} / {show.totalEpisodes}</strong>
            <span>{progressPercent.toFixed(1)}% Complete</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          <div className="progress-actions">
            <select
              value={statusVal}
              onChange={(e) => saveWatchlist(e.target.value, epVal)}
              disabled={!user}
            >
              <option value="Watching">Watching</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
              <option value="Dropped">Dropped</option>
              <option value="Plan to Watch">Plan to Watch</option>
            </select>
            <button
              id="incrementEpBtn"
              type="button"
              className="btn btn-rose"
              disabled={!user}
              onClick={() => {
                const nextEp = Math.min(total, Number(epVal) + 1);
                const nextStatus = nextEp >= total ? 'Completed' : 'Watching';
                saveWatchlist(nextStatus, nextEp);
              }}
            >
              +1 Episode
            </button>
          </div>
        </div>
      </div>

      <div className="panel-box">
        <h3>Community Reviews ({(show.reviews || []).length})</h3>
        {user ? (
          <form onSubmit={handleReviewSubmit} className="review-form">
            <input
              type="number"
              min="1"
              max="10"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              required
            />
            <input
              id="reviewTextInput"
              type="text"
              placeholder="Share your review..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              required
            />
            <button type="submit" id="submitReviewBtn" className="btn btn-rose">
              Post Review
            </button>
          </form>
        ) : (
          <p className="muted-note">Please <Link to="/login">Sign In</Link> or click Demo Member Sign-In to review.</p>
        )}

        <div className="reviews-list">
          {(show.reviews || []).length === 0 ? (
            <p className="muted-note">No member reviews yet. Be the first to rate this title.</p>
          ) : (
            show.reviews.map((rev) => (
              <div key={rev.id} className="review-item">
                <div className="review-top">
                  <strong>{rev.authorName || 'Member'}</strong>
                  <span className="rating-chip">{rev.rating} / 10</span>
                </div>
                <p>{rev.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
