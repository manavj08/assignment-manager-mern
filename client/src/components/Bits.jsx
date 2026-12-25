import { Link } from 'react-router-dom';

const COLORS = { pending: 'warning', submitted: 'info', graded: 'success', overdue: 'danger', draft: 'secondary', published: 'primary' };

export const StatusBadge = ({ status }) => (
  <span className={`badge text-bg-${COLORS[status] || 'secondary'} text-capitalize`}>{status}</span>
);

export const ErrorAlert = ({ message }) =>
  message ? <div className="alert alert-danger" role="alert">{message}</div> : null;

export const OkAlert = ({ message }) =>
  message ? <div className="alert alert-success" role="status">{message}</div> : null;

export const Spinner = () => <div className="text-center my-5" role="status">Loading…</div>;

export const StatCard = ({ label, value, tone = '' }) => (
  <div className="col-6 col-md-4 col-lg">
    <div className={`card stat-card h-100 ${tone}`}>
      <div className="card-body">
        <div className="stat-number">{value}</div>
        <div className="text-body-secondary small">{label}</div>
      </div>
    </div>
  </div>
);

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="d-flex justify-content-center align-items-center gap-3 mt-3">
      <button className="btn btn-outline-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="small">Page {page} of {pages}</span>
      <button className="btn btn-outline-secondary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

export const BackLink = ({ to = '/assignments', children = '← Back to assignments' }) => (
  <Link to={to} className="btn btn-link px-0 mb-2">{children}</Link>
);
