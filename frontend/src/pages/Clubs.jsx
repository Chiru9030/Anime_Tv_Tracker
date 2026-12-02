import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function Clubs({ user, onFlash }) {
  const [clubs, setClubs] = useState([]);
  const [clubName, setClubName] = useState('');
  const [clubDesc, setClubDesc] = useState('');
  const [postText, setPostText] = useState('');
  const [spoilerFlag, setSpoilerFlag] = useState(false);
  const [revealed, setRevealed] = useState({});

  const loadClubs = () => {
    axios
      .get(`${API_BASE}/api/clubs`)
      .then((res) => setClubs(Array.isArray(res.data) ? res.data : []))
      .catch(() => setClubs([]));
  };

  useEffect(() => {
    loadClubs();
  }, [user]);

  const handleCreateClub = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem('token');
    if (!token) {
      onFlash('Sign in to create a discussion club.');
      return;
    }
    try {
      await axios.post(
        `${API_BASE}/api/clubs`,
        { name: clubName, description: clubDesc },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClubName('');
      setClubDesc('');
      onFlash('Club created cleanly.');
      loadClubs();
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Failed to create club');
    }
  };

  const handleJoin = async (clubId) => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      onFlash('Sign in to join clubs.');
      return;
    }
    await axios.post(`${API_BASE}/api/clubs/${clubId}/join`, {}, { headers: { Authorization: `Bearer ${token}` } });
    onFlash('Joined club!');
    loadClubs();
  };

  const handlePost = async (e, clubId) => {
    e.preventDefault();
    const token = sessionStorage.getItem('token');
    if (!token || !postText.trim()) return;
    try {
      await axios.post(
        `${API_BASE}/api/clubs/${clubId}/post`,
        { text: postText, spoilers: spoilerFlag },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPostText('');
      setSpoilerFlag(false);
      onFlash('Comment posted to club feed.');
      loadClubs();
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Join the club first to post.');
    }
  };

  return (
    <div className="clubs-page">
      <div className="panel-box">
        <h2>Community Watch Clubs &amp; Spoiler-Safe Discussions</h2>
        {user && (
          <form onSubmit={handleCreateClub} className="club-create-form">
            <input
              type="text"
              placeholder="New Club Name"
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Topic focus / description"
              value={clubDesc}
              onChange={(e) => setClubDesc(e.target.value)}
            />
            <button type="submit" className="btn btn-rose">
              Create Club
            </button>
          </form>
        )}
      </div>

      {clubs.map((club) => {
        const isMember = user && (club.members || []).includes(user.id);
        return (
          <article key={club._id} className="panel-box">
            <div className="detail-head">
              <div>
                <h3>{club.name}</h3>
                <p className="muted-note">{club.description}</p>
              </div>
              {!isMember ? (
                <button type="button" className="btn btn-rose" onClick={() => handleJoin(club._id)}>
                  Join ({(club.members || []).length})
                </button>
              ) : (
                <span className="ep-pill">Member ({(club.members || []).length})</span>
              )}
            </div>

            {isMember && (
              <form onSubmit={(e) => handlePost(e, club._id)} className="review-form">
                <input
                  type="text"
                  placeholder="Share theory or episode note..."
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  required
                />
                <label className="check-label">
                  <input type="checkbox" checked={spoilerFlag} onChange={(e) => setSpoilerFlag(e.target.checked)} />
                  Spoiler
                </label>
                <button type="submit" className="btn btn-rose">
                  Post
                </button>
              </form>
            )}

            <div className="reviews-list">
              {(club.posts || []).map((post) => {
                const isHidden = post.spoilers && !revealed[post.id];
                return (
                  <div key={post.id} className="review-item">
                    <div className="review-top">
                      <strong>{post.authorName || 'Member'}</strong>
                      {post.spoilers && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setRevealed({ ...revealed, [post.id]: !revealed[post.id] })}
                        >
                          {isHidden ? 'Reveal Spoiler' : 'Hide Spoiler'}
                        </button>
                      )}
                    </div>
                    <p className={isHidden ? 'spoiler-blur' : ''}>{post.text}</p>
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}
