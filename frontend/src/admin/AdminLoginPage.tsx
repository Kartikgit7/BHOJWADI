import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@bhojwadi.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      if (user.role !== 'admin' && user.role !== 'superadmin') {
        logout();
        setError('Access denied. Only administrator accounts can sign in here.');
        return;
      }
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1D1714] via-[#2A1D18] to-[#562011] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-7 md:p-9">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-lg mb-3">
            <Flame className="w-7 h-7" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-ink">Bhojwadi Admin Console</h1>
          <p className="text-xs text-ink-subtle mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            Store CMS, 3D Studio, Orders, Members &amp; Live Support
          </p>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-ink-muted block mb-1">Admin Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-ink-muted block mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-primary hover:bg-primary-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition"
          >
            {busy ? 'Signing in…' : 'Enter Admin Console'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 p-3 rounded-lg bg-surface-low border border-outline-soft text-[11px] text-ink-muted text-center">
          Default seeded admin: <span className="font-price font-bold text-ink">admin@bhojwadi.com</span> /{' '}
          <span className="font-price font-bold text-ink">admin123</span>
        </div>

        <div className="text-center mt-4">
          <Link to="/" className="text-xs font-semibold text-primary hover:underline">
            ← Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
