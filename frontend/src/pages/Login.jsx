import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function Login({ onAuth, onFlash }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = `${API_BASE}/api/auth/${mode}`;
      const body = mode === 'register' ? { name, email, password } : { email, password };
      const res = await axios.post(url, body);
      sessionStorage.setItem('token', res.data.token);
      sessionStorage.setItem('anime_user', JSON.stringify(res.data.user));
      onAuth(res.data.user);
      onFlash(`Welcome, ${res.data.user.name}`);
      navigate('/');
    } catch (err) {
      onFlash(err.response?.data?.msg || 'Authentication failed');
    }
  };

  return (
    <div className="panel-box auth-card">
      <h2>{mode === 'login' ? 'Member Sign In' : 'Create AnimeTracker Account'}</h2>
      <form onSubmit={handleSubmit} className="auth-stack">
        {mode === 'register' && (
          <input placeholder="Display Name" value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input placeholder="Email Address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input placeholder="Password (min 8 chars)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" className="btn btn-rose">
          {mode === 'login' ? 'Sign In' : 'Register'}
        </button>
      </form>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
      >
        {mode === 'login' ? 'Need an account? Register' : 'Already registered? Sign In'}
      </button>
    </div>
  );
}
