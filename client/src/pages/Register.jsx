import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { ErrorAlert } from '../components/Bits.jsx';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try { await register({ name: form.name, email: form.email, password: form.password }); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <main className="container auth-wrap py-5">
      <div className="card shadow-sm"><div className="card-body p-4">
        <h1 className="h3 mb-1">Student registration</h1>
        <p className="text-body-secondary">Faculty accounts are created by faculty or the administrator.</p>
        <ErrorAlert message={error} />
        <form onSubmit={submit} noValidate>
          <div className="mb-3"><label htmlFor="name" className="form-label">Full name</label>
            <input id="name" className="form-control" autoComplete="name" required value={form.name} onChange={set('name')} /></div>
          <div className="mb-3"><label htmlFor="email" className="form-label">Email</label>
            <input id="email" type="email" className="form-control" autoComplete="email" required value={form.email} onChange={set('email')} /></div>
          <div className="mb-3"><label htmlFor="password" className="form-label">Password</label>
            <input id="password" type="password" className="form-control" autoComplete="new-password" required aria-describedby="pwHelp" value={form.password} onChange={set('password')} />
            <div id="pwHelp" className="form-text">At least 8 characters with a letter and a number.</div></div>
          <div className="mb-3"><label htmlFor="confirm" className="form-label">Confirm password</label>
            <input id="confirm" type="password" className="form-control" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} /></div>
          <button className="btn btn-primary w-100" disabled={busy}>{busy ? 'Creating…' : 'Register'}</button>
        </form>
        <p className="mt-3 mb-0 small">Already registered? <Link to="/login">Log in</Link></p>
      </div></div>
    </main>
  );
}
