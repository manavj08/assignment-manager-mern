import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { fmt } from '../util.js';
import { ErrorAlert, Pagination, Spinner } from '../components/Bits.jsx';

export default function AuditLog() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/audit?page=${page}`).then(setData).catch((e) => setError(e.message)); }, [page]);

  if (!data) return error ? <ErrorAlert message={error} /> : <Spinner />;
  return (
    <>
      <h1 className="h3">Activity log</h1>
      <p className="text-body-secondary">Who did what, and when.</p>
      <div className="table-responsive">
        <table className="table table-sm align-middle">
          <thead><tr><th scope="col">When</th><th scope="col">User</th><th scope="col">Action</th><th scope="col">Details</th></tr></thead>
          <tbody>
            {data.items.map((l) => (
              <tr key={l._id}>
                <td className="text-nowrap">{fmt(l.createdAt)}</td>
                <td>{l.actorName}</td>
                <td><span className="badge text-bg-secondary">{l.action} · {l.entity}</span></td>
                <td>{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />
    </>
  );
}
