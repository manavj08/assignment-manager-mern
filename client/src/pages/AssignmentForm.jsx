import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { toLocalInput } from '../util.js';
import { BackLink, ErrorAlert, Spinner } from '../components/Bits.jsx';

const empty = { title: '', subject: '', description: '', dueDate: '', maxMarks: 10, status: 'published' };

export default function AssignmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    if (!id) return;
    api.get(`/assignments/${id}`)
      .then((d) => setForm({ ...d.assignment, dueDate: toLocalInput(d.assignment.dueDate) }))
      .catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.dueDate) return setError('Please choose a due date');
    setBusy(true);
    const body = { ...form, maxMarks: Number(form.maxMarks), dueDate: new Date(form.dueDate).toISOString() };
    try {
      const d = id ? await api.put(`/assignments/${id}`, body) : await api.post('/assignments', body);
      navigate(`/assignments/${d.assignment._id}`);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  if (loading) return <Spinner />;
  return (
    <div style={{ maxWidth: 720 }}>
      <BackLink />
      <h1 className="h3">{id ? 'Edit assignment' : 'New assignment'}</h1>
      <ErrorAlert message={error} />
      <form onSubmit={submit} noValidate>
        <div className="mb-3"><label htmlFor="title" className="form-label">Title</label>
          <input id="title" className="form-control" required maxLength={120} value={form.title} onChange={set('title')} /></div>
        <div className="row">
          <div className="col-md-6 mb-3"><label htmlFor="subject" className="form-label">Subject</label>
            <input id="subject" className="form-control" required maxLength={60} value={form.subject} onChange={set('subject')} /></div>
          <div className="col-md-6 mb-3"><label htmlFor="maxMarks" className="form-label">Maximum marks</label>
            <input id="maxMarks" type="number" min="1" max="1000" className="form-control" required value={form.maxMarks} onChange={set('maxMarks')} /></div>
        </div>
        <div className="mb-3"><label htmlFor="description" className="form-label">Instructions</label>
          <textarea id="description" rows="6" className="form-control" required maxLength={5000} value={form.description} onChange={set('description')} /></div>
        <div className="row">
          <div className="col-md-6 mb-3"><label htmlFor="dueDate" className="form-label">Due date and time</label>
            <input id="dueDate" type="datetime-local" className="form-control" required value={form.dueDate} onChange={set('dueDate')} /></div>
          <div className="col-md-6 mb-3"><label htmlFor="status" className="form-label">Visibility</label>
            <select id="status" className="form-select" value={form.status} onChange={set('status')}>
              <option value="published">Published (students can see it)</option>
              <option value="draft">Draft (hidden from students)</option>
            </select></div>
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save assignment'}</button>
      </form>
    </div>
  );
}
