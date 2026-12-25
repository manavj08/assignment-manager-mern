import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { fmt } from '../util.js';
import { ErrorAlert, Spinner } from '../components/Bits.jsx';

export default function Notifications() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.get('/notifications').then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const markAll = async () => { try { await api.put('/notifications/read-all'); load(); } catch (e) { setError(e.message); } };
  const markOne = async (n) => { if (!n.read) { try { await api.put(`/notifications/${n._id}/read`); load(); } catch { /* ignore */ } } };

  if (!data) return error ? <ErrorAlert message={error} /> : <Spinner />;
  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Notifications</h1>
        <button className="btn btn-outline-secondary btn-sm" onClick={markAll} disabled={!data.unread}>Mark all as read</button>
      </div>
      <ErrorAlert message={error} />
      {data.items.length === 0 && <p className="text-body-secondary">You have no notifications.</p>}
      <div className="list-group">
        {data.items.map((n) => (
          <div key={n._id} className={`list-group-item d-flex justify-content-between align-items-start ${n.read ? '' : 'notif-unread'}`}>
            <div>
              {n.link ? <Link to={n.link} onClick={() => markOne(n)}>{n.message}</Link> : n.message}
              <div className="small text-body-secondary">{fmt(n.createdAt)}</div>
            </div>
            {!n.read && <button className="btn btn-sm btn-link" onClick={() => markOne(n)}>Mark read</button>}
          </div>
        ))}
      </div>
    </>
  );
}
