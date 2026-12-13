import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';
import { Alert } from '../components/Feedback';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formEvent: React.FormEvent): Promise<void> {
    formEvent.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate('/');
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not sign in. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-14 sm:py-20">
      <div className="card p-6 sm:p-8">
        <h1 className="display text-3xl text-ink-900">Welcome back</h1>
        <p className="mt-2 text-sm text-ink-500">
          Sign in to book tickets and manage your bookings.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <Alert>{error}</Alert>}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          New here?{' '}
          <Link to="/register" className="link">
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-surface/60 p-4">
        <p className="text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
          Seeded demo accounts
        </p>
        <dl className="mt-2.5 space-y-1.5 text-xs text-ink-600">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-mono">admin@example.com</dt>
            <dd className="text-ink-500">Password123! · admin</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-mono">user@example.com</dt>
            <dd className="text-ink-500">Password123! · user</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
