'use client';

import { useState } from 'react';
import { apiFetch, setToken } from '../lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === 'register') {
        await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
      }
      const res = await apiFetch<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(res.token);
      window.location.href = '/dashboard';
    } catch (e: any) {
      setError(e?.message ?? 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-6">
      <header className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-xl font-semibold">Job Application Copilot</h1>
        <p className="mt-2 text-sm text-slate-600">Local auth (personal use). Nothing auto-submits applications.</p>
      </header>

      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex gap-2">
          <button
            className={`rounded-lg px-3 py-1.5 text-sm ring-1 ${
              mode === 'login' ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-200'
            }`}
            onClick={() => setMode('login')}
          >
            Login
          </button>
          <button
            className={`rounded-lg px-3 py-1.5 text-sm ring-1 ${
              mode === 'register' ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white ring-slate-200'
            }`}
            onClick={() => setMode('register')}
          >
            Register
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password</span>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'min 12 characters' : '••••••••••••'}
            />
          </label>

          {error ? <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</div> : null}

          <button
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            disabled={busy}
            onClick={submit}
          >
            {busy ? 'Working…' : mode === 'register' ? 'Register + Login' : 'Login'}
          </button>
        </div>
      </section>
    </main>
  );
}

