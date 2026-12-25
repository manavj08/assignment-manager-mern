import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { fmt, fileSize } from '../util.js';
import { BackLink, ErrorAlert, OkAlert, Spinner, StatusBadge } from '../components/Bits.jsx';

function Header({ a }) {
  return (
    <div className="card mb-4"><div className="card-body">
      <div className="d-flex justify-content-between flex-wrap gap-2">
        <h1 className="h3 mb-1">{a.title}</h1>
        {a.status === 'draft' && <StatusBadge status="draft" />}
      </div>
      <p className="text-body-secondary mb-2">{a.subject} · Max marks {a.maxMarks} · Due {fmt(a.dueDate)}{a.createdBy?.name ? ` · By ${a.createdBy.name}` : ''}</p>
      <p className="pre-wrap mb-0">{a.description}</p>
    </div></div>
  );
}

function StudentView({ a, sub, status, reload }) {
  const [text, setText] = useState(sub?.text || '');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const graded = status === 'graded';

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setOk(''); setBusy(true);
    const form = new FormData();
    form.append('text', text);
    if (file) form.append('file', file);
    try {
      await api.upload(`/assignments/${a._id}/submission`, form);
      setOk(sub ? 'Submission updated' : 'Submitted successfully'); setFile(null); reload();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const download = () => api.download(`/submissions/${sub._id}/file`, sub.file.originalName).catch((e) => setError(e.message));

  return (
    <div className="card"><div className="card-body">
      <h2 className="h5">Your submission <StatusBadge status={status} /></h2>
      {sub?.isLate && <p className="text-danger small">Submitted after the deadline.</p>}
      {sub && <p className="small text-body-secondary">Last submitted {fmt(sub.submittedAt)}</p>}
      {graded && (
        <div className="alert alert-success" role="status">
          <strong>Marks: {sub.marks}/{a.maxMarks}</strong>
          {sub.feedback && <div className="pre-wrap mt-1">Feedback: {sub.feedback}</div>}
        </div>
      )}
      <ErrorAlert message={error} /><OkAlert message={ok} />
      {sub?.file && <p>Attached: <button className="btn btn-link p-0 align-baseline" onClick={download}>{sub.file.originalName}</button> ({fileSize(sub.file.size)})</p>}
      {graded ? sub.text && <div><div className="fw-semibold">Your answer</div><p className="pre-wrap">{sub.text}</p></div> : (
        <form onSubmit={submit} noValidate>
          <div className="mb-3"><label htmlFor="text" className="form-label">Answer / notes</label>
            <textarea id="text" rows="6" className="form-control" maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div className="mb-3"><label htmlFor="file" className="form-label">Attach file (PDF, DOC, DOCX or ZIP)</label>
            <input id="file" type="file" accept=".pdf,.doc,.docx,.zip" className="form-control" onChange={(e) => setFile(e.target.files[0] || null)} /></div>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Uploading…' : sub ? 'Update submission' : 'Submit'}</button>
        </form>
      )}
    </div></div>
  );
}

function GradeCard({ s, max, onSaved }) {
  const [marks, setMarks] = useState(s.marks ?? '');
  const [feedback, setFeedback] = useState(s.feedback || '');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const save = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try { await api.put(`/submissions/${s._id}/grade`, { marks, feedback }); setMsg({ type: 'ok', text: 'Saved' }); onSaved(); }
    catch (err) { setMsg({ type: 'err', text: err.message }); }
  };
  const download = () => api.download(`/submissions/${s._id}/file`, s.file.originalName).catch((e) => setMsg({ type: 'err', text: e.message }));

  return (
    <div className="card mb-3"><div className="card-body">
      <div className="d-flex justify-content-between flex-wrap">
        <div><strong>{s.student.name}</strong> <span className="text-body-secondary small">{s.student.email}</span></div>
        <div className="small">{fmt(s.submittedAt)} {s.isLate && <span className="badge text-bg-danger">Late</span>} {s.marks !== null && <span className="badge text-bg-success">Graded</span>}</div>
      </div>
      {s.text && <p className="pre-wrap border rounded p-2 mt-2 mb-2">{s.text}</p>}
      {s.file && <p className="mb-2">File: <button className="btn btn-link p-0 align-baseline" onClick={download}>{s.file.originalName}</button> ({fileSize(s.file.size)})</p>}
      <form onSubmit={save} className="row g-2 align-items-end" noValidate>
        <div className="col-6 col-md-2"><label htmlFor={`m-${s._id}`} className="form-label small mb-0">Marks (max {max})</label>
          <input id={`m-${s._id}`} type="number" min="0" max={max} step="any" className="form-control" required value={marks} onChange={(e) => setMarks(e.target.value)} /></div>
        <div className="col-12 col-md-7"><label htmlFor={`f-${s._id}`} className="form-label small mb-0">Feedback</label>
          <input id={`f-${s._id}`} className="form-control" maxLength={2000} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></div>
        <div className="col-6 col-md-3"><button className="btn btn-primary w-100">Save grade</button></div>
      </form>
      {msg.text && <div className={`small mt-2 ${msg.type === 'ok' ? 'text-success' : 'text-danger'}`} role="status">{msg.text}</div>}
    </div></div>
  );
}

function FacultyView({ a }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.get(`/assignments/${a._id}/submissions`).then(setData).catch((e) => setError(e.message)), [a._id]);
  useEffect(() => { load(); }, [load]);

  if (!data) return error ? <ErrorAlert message={error} /> : <Spinner />;
  const graded = data.submissions.filter((s) => s.marks !== null).length;
  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="h5 mb-0">Submissions: {data.submissions.length}/{data.totalStudents} · Graded: {graded}</h2>
        <div className="d-flex gap-2">
          <Link className="btn btn-outline-secondary btn-sm" to={`/assignments/${a._id}/edit`}>Edit</Link>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => api.download(`/assignments/${a._id}/submissions/export`, 'results.csv').catch((e) => setError(e.message))}>Export CSV</button>
        </div>
      </div>
      <ErrorAlert message={error} />
      {data.submissions.length === 0 && <p className="text-body-secondary">No submissions yet.</p>}
      {data.submissions.map((s) => <GradeCard key={s._id} s={s} max={a.maxMarks} onSaved={load} />)}
      {data.pendingStudents.length > 0 && (
        <div className="card mt-4"><div className="card-body">
          <h3 className="h6">Not submitted yet ({data.pendingStudents.length})</h3>
          <p className="mb-0 small">{data.pendingStudents.map((s) => s.name).join(', ')}</p>
        </div></div>
      )}
    </>
  );
}

export default function AssignmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.get(`/assignments/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  if (error) return <><BackLink /><ErrorAlert message={error} /></>;
  if (!data) return <Spinner />;
  return (
    <>
      <BackLink />
      <Header a={data.assignment} />
      {user.role === 'faculty'
        ? <FacultyView a={data.assignment} />
        : <StudentView key={data.mySubmission?.submittedAt || 'new'} a={data.assignment} sub={data.mySubmission} status={data.myStatus} reload={load} />}
    </>
  );
}
