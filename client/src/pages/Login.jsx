import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { useTheme } from '../ThemeContext.jsx';
import { ErrorAlert } from '../components/Bits.jsx';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggle } = useTheme();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try { await login(form.email, form.password); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <main className="container auth-wrap py-5">
      <div className="text-end mb-2">
        <button className="btn btn-outline-secondary btn-sm" onClick={toggle} aria-label="Toggle dark or light mode">{theme === 'dark' ? '☀️ Light' : '🌙 Dark'}</button>
      </div>
      <div className="card shadow-sm"><div className="card-body p-4">
        <h1 className="h3 mb-1">🎓 Assignment Manager</h1>
        <p className="text-body-secondary">Log in to continue</p>
        <ErrorAlert message={error} />
        <form onSubmit={submit} noValidate>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Email</label>
            <input id="email" type="email" className="form-control" autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="mb-3">
            <label htmlFor="password" className="form-label">Password</label>
            <input id="password" type="password" className="form-control" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <p className="mt-3 mb-0 small">New student? <Link to="/register">Create an account</Link></p>
      </div></div>
    </main>
  );
}
