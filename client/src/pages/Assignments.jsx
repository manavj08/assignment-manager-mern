import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { fmt } from '../util.js';
import { ErrorAlert, OkAlert, Pagination, Spinner, StatusBadge } from '../components/Bits.jsx';

export default function Assignments() {
  const { user } = useAuth();
  const isFaculty = user.role === 'faculty';
  const [filters, setFilters] = useState({ q: '', status: '', sort: 'due', page: 1 });
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  // Debounce the search box so we don't call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === search ? f : { ...f, q: search, page: 1 })), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams({ sort: filters.sort, page: filters.page });
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    let alive = true;
    api.get(`/assignments?${params}`).then((d) => alive && (setData(d), setError(''))).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [filters]);

  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.title}" and all its submissions? This cannot be undone.`)) return;
    try {
      await api.del(`/assignments/${a._id}`);
      setOk('Assignment deleted');
      setFilters((f) => ({ ...f }));
    } catch (e) { setError(e.message); }
  };

  const statusOptions = isFaculty ? ['draft', 'published'] : ['pending', 'submitted', 'graded', 'overdue'];

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h1 className="h3 mb-0">{isFaculty ? 'My assignments' : 'Assignments'}</h1>
        {isFaculty && <Link className="btn btn-primary" to="/assignments/new">+ New assignment</Link>}
      </div>
      <div className="row g-2 mb-3">
        <div className="col-md-6"><label htmlFor="q" className="visually-hidden">Search</label>
          <input id="q" className="form-control" placeholder="Search by title or subject" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="col-6 col-md-3"><label htmlFor="status" className="visually-hidden">Status</label>
          <select id="status" className="form-select" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">All statuses</option>
            {statusOptions.map((s) => <option key={s} value={s} className="text-capitalize">{s}</option>)}
          </select></div>
        <div className="col-6 col-md-3"><label htmlFor="sort" className="visually-hidden">Sort</label>
          <select id="sort" className="form-select" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}>
            <option value="due">Sort: due date</option>
            <option value="newest">Sort: newest first</option>
          </select></div>
      </div>
      <ErrorAlert message={error} /><OkAlert message={ok} />
      {!data ? <Spinner /> : data.items.length === 0 ? <p className="text-body-secondary">No assignments found.</p> : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <caption className="visually-hidden">Assignments list</caption>
            <thead><tr>
              <th scope="col">Title</th><th scope="col">Subject</th><th scope="col">Due</th>
              <th scope="col">{isFaculty ? 'Max marks' : 'Marks'}</th>
              <th scope="col">Status</th>
              {isFaculty && <th scope="col">Submissions</th>}
              {isFaculty && <th scope="col"><span className="visually-hidden">Actions</span></th>}
            </tr></thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a._id}>
                  <td><Link to={`/assignments/${a._id}`}>{a.title}</Link></td>
                  <td>{a.subject}</td>
                  <td className="text-nowrap">{fmt(a.dueDate)}</td>
                  <td>{isFaculty ? a.maxMarks : a.myMarks !== null && a.myMarks !== undefined ? `${a.myMarks}/${a.maxMarks}` : `-/${a.maxMarks}`}</td>
                  <td><StatusBadge status={isFaculty ? a.status : a.myStatus} /></td>
                  {isFaculty && <td>{a.submitted} <span className="text-body-secondary small">({a.graded} graded)</span></td>}
                  {isFaculty && (
                    <td className="text-nowrap text-end">
                      <Link className="btn btn-sm btn-outline-secondary me-1" to={`/assignments/${a._id}/edit`}>Edit</Link>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(a)}>Delete</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => setFilters({ ...filters, page: p })} />}
    </>
  );
}
