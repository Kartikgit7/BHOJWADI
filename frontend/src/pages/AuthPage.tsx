import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const { content, showToast } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast(`Welcome back, ${user.fullName.split(' ')[0]}!`);
        navigate('/account');
      } else {
        const user = await register({ fullName, email, phone, password });
        showToast(`Account created! Namaste ${user.fullName.split(' ')[0]}.`);
        navigate('/account');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-xl border border-outline-soft shadow-card p-6 md:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center mb-3 shadow-sm">
            <Flame className="w-6 h-6" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-ink">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-xs text-ink-subtle mt-1">
            {content?.brand.name || 'Bhojwadi Masale'} • Orders, Chat &amp; Live Support
          </p>
        </div>

        <div className="grid grid-cols-2 bg-surface-low p-1 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 text-xs font-bold rounded-md transition ${
              mode === 'login' ? 'bg-white text-primary shadow-sm' : 'text-ink-muted'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 text-xs font-bold rounded-md transition ${
              mode === 'register' ? 'bg-white text-primary shadow-sm' : 'text-ink-muted'
            }`}
          >
            New Customer
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-md bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 rounded-md border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number (+91)"
                className="w-full px-3.5 py-2.5 rounded-md border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
              />
            </>
          )}
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 rounded-md border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
          />
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="w-full px-3.5 py-2.5 rounded-md border border-outline-soft bg-canvas text-sm focus:bg-white focus:outline-none focus:border-primary"
          />

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-[6px] bg-primary hover:bg-primary-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Account Quick Fill */}
        <div className="mt-6 pt-5 border-t border-outline-soft">
          <div className="text-[11px] font-bold uppercase text-ink-subtle mb-2 text-center">
            Quick Demo Customer
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setEmail('aarav@example.com');
              setPassword('user123');
            }}
            className="w-full py-2 px-3 rounded-md border border-outline-soft bg-surface-low hover:bg-surface-high text-xs font-semibold text-ink transition"
          >
            Fill Customer Demo (aarav@example.com)
          </button>
        </div>
      </div>
    </main>
  );
}
