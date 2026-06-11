import React from 'react';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, Input } from '../components/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('admin@managerhr.local');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-md border border-line bg-white p-8 shadow-soft">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">Internal HR</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">Manager HR</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in with your company account.</p>
        </div>
        <div className="space-y-4">
          <Input label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <Input label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </div>
        {error && <p className="mt-4 rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">{error}</p>}
        <Button className="mt-6 w-full" disabled={loading}>
          <LogIn size={18} />
          {loading ? 'Signing in...' : 'Login'}
        </Button>
      </form>
    </main>
  );
}
