import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Show from './pages/Show.jsx';
import Clubs from './pages/Clubs.jsx';
import Analytics from './pages/Analytics.jsx';
import Sidebar from './components/Sidebar.jsx';

import './styles.css';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('anime_user');
      return saved ? JSON.parse(saved) : null;
    } catch (_err) {
      return null;
    }
  });
  const [toast, setToast] = useState('');

  useEffect(() => {
    document.body.classList.add('cinema-dark');
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleDemoSignIn = async () => {
    try {
      const res = await axios.post(`${API_BASE}/api/auth/demo`);
      sessionStorage.setItem('token', res.data.token);
      sessionStorage.setItem('anime_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      flash(`Signed in as ${res.data.user.name}`);
    } catch (err) {
      flash(err.response?.data?.msg || 'Demo login failed');
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('anime_user');
    setUser(null);
    flash('Signed out cleanly.');
  };

  return (
    <BrowserRouter>
      <header className="topbar">
        <div className="topbar-left">
          <Link to="/" className="brand-link">
            <span className="brand-mark">AT</span>
            <span>AnimeTracker</span>
          </Link>
          <span className="version-pill">v1.0.0 SQLite WAL</span>
        </div>

        <nav className="topnav">
          <Link to="/">Catalog</Link>
          <Link to="/clubs">Clubs</Link>
          <Link to="/analytics">Analytics</Link>
          {!user ? (
            <>
              <Link to="/login">Sign In</Link>
              <button type="button" id="demoMemberBtn" className="btn btn-rose" onClick={handleDemoSignIn}>
                Demo Member Sign-In
              </button>
            </>
          ) : (
            <div className="user-controls">
              <span className="user-chip">{user.name}</span>
              <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
                Sign Out
              </button>
            </div>
          )}
        </nav>
      </header>

      <div className="main-content-layout">
        <main className="content-area">
          <Routes>
            <Route path="/" element={<Home user={user} onFlash={flash} />} />
            <Route path="/show/:id" element={<Show user={user} onFlash={flash} />} />
            <Route path="/login" element={<Login onAuth={(u) => setUser(u)} onFlash={flash} />} />
            <Route path="/clubs" element={<Clubs user={user} onFlash={flash} />} />
            <Route path="/analytics" element={<Analytics user={user} />} />
          </Routes>
        </main>

        <aside className="sidebar-area">
          <Sidebar user={user} />
        </aside>
      </div>

      {toast && <div className="toast-banner">{toast}</div>}
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
