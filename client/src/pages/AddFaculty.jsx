import { useState } from 'react';
import { api } from '../api.js';
import { ErrorAlert, OkAlert } from '../components/Bits.jsx';

export default function AddFaculty() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setOk('');
    try {
      const d = await api.post('/auth/faculty', form);
      setOk(`Faculty account created for ${d.user.email}`);
      setForm({ name: '', email: '', password: '' });
    } catch (err) { setError(err.message); }
  };

  return (
    <div style={{ maxWidth: 480 }}>
      <h1 className="h3">Add faculty account</h1>
      <ErrorAlert message={error} /><OkAlert message={ok} />
      <form onSubmit={submit} noValidate>
        <div className="mb-3"><label htmlFor="name" className="form-label">Full name</label>
          <input id="name" className="form-control" required value={form.name} onChange={set('name')} /></div>
        <div className="mb-3"><label htmlFor="email" className="form-label">Email</label>
          <input id="email" type="email" className="form-control" required value={form.email} onChange={set('email')} /></div>
        <div className="mb-3"><label htmlFor="password" className="form-label">Temporary password</label>
          <input id="password" type="password" className="form-control" autoComplete="new-password" required value={form.password} onChange={set('password')} />
          <div className="form-text">At least 8 characters with a letter and a number.</div></div>
        <button className="btn btn-primary">Create faculty</button>
      </form>
    </div>
  );
}
