import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { fmt } from '../util.js';
import { ErrorAlert, Spinner, StatCard } from '../components/Bits.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorAlert message={error} />;
  if (!data) return <Spinner />;

  if (data.role === 'faculty') {
    const s = data.stats;
    return (
      <>
        <h1 className="h3 mb-3">Welcome, {user.name}</h1>
        <div className="row g-3 mb-4">
          <StatCard label="My assignments" value={s.assignments} />
          <StatCard label="Published" value={s.published} tone="ok" />
          <StatCard label="Submissions received" value={s.submissions} />
          <StatCard label="Waiting to be graded" value={s.toGrade} tone="warn" />
          <StatCard label="Students registered" value={data.totalStudents} />
        </div>
        <div className="card"><div className="card-body">
          <h2 className="h5">Submission progress</h2>
          {data.perAssignment.length === 0 && <p className="text-body-secondary mb-0">No published assignments yet. <Link to="/assignments/new">Create one</Link>.</p>}
          {data.perAssignment.map((a) => {
            const total = Math.max(data.totalStudents, 1);
            const subPct = Math.min(100, Math.round((a.submitted / total) * 100));
            return (
              <div className="mb-3" key={a._id}>
                <div className="d-flex justify-content-between small">
                  <Link to={`/assignments/${a._id}`}>{a.title}</Link>
                  <span>{a.submitted}/{data.totalStudents} submitted · {a.graded} graded</span>
                </div>
                <div className="progress" role="progressbar" aria-label={`${a.title} submissions`} aria-valuenow={subPct} aria-valuemin="0" aria-valuemax="100">
                  <div className="progress-bar" style={{ width: `${subPct}%` }}>{subPct}%</div>
                </div>
              </div>
            );
          })}
        </div></div>
      </>
    );
  }

  const s = data.stats;
  return (
    <>
      <h1 className="h3 mb-3">Hello, {user.name}</h1>
      <div className="row g-3 mb-4">
        <StatCard label="Total assignments" value={s.total} />
        <StatCard label="Pending" value={s.pending} tone="warn" />
        <StatCard label="Submitted" value={s.submitted} />
        <StatCard label="Graded" value={s.graded} tone="ok" />
        <StatCard label="Overdue" value={s.overdue} tone="bad" />
      </div>
      <div className="row g-3">
        <div className="col-lg-6"><div className="card h-100"><div className="card-body">
          <h2 className="h5">Upcoming deadlines</h2>
          {data.upcoming.length === 0 ? <p className="text-body-secondary mb-0">Nothing pending. 🎉</p> : (
            <ul className="list-group list-group-flush">
              {data.upcoming.map((a) => (
                <li key={a._id} className="list-group-item px-0">
                  <Link to={`/assignments/${a._id}`}>{a.title}</Link>
                  <div className="small text-body-secondary">{a.subject} · due {fmt(a.dueDate)}</div>
                </li>
              ))}
            </ul>
          )}
        </div></div></div>
        <div className="col-lg-6"><div className="card h-100"><div className="card-body">
          <h2 className="h5">Recent results {data.averagePercent !== null && <span className="badge text-bg-success ms-2">Average {data.averagePercent}%</span>}</h2>
          {data.recentResults.length === 0 ? <p className="text-body-secondary mb-0">No graded work yet.</p> : (
            <ul className="list-group list-group-flush">
              {data.recentResults.map((r) => (
                <li key={r.assignmentId} className="list-group-item px-0 d-flex justify-content-between">
                  <Link to={`/assignments/${r.assignmentId}`}>{r.title}</Link>
                  <strong>{r.marks}/{r.maxMarks}</strong>
                </li>
              ))}
            </ul>
          )}
        </div></div></div>
      </div>
    </>
  );
}
