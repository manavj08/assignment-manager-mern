import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { useTheme } from '../ThemeContext.jsx';
import { api } from '../api.js';

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    let alive = true;
    const load = () => api.get('/notifications').then((d) => alive && setUnread(d.unread)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [location.pathname]);

  const link = ({ isActive }) => 'nav-link' + (isActive ? ' active fw-semibold' : '');
  const isFaculty = user.role === 'faculty';

  return (
    <>
      <a href="#main" className="skip-link btn btn-light">Skip to content</a>
      <nav className="navbar navbar-expand-lg bg-body-tertiary border-bottom" aria-label="Main navigation">
        <div className="container">
          <Link className="navbar-brand fw-bold" to="/">🎓 Assignment Manager</Link>
          <button className="navbar-toggler" type="button" aria-controls="nav" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse ${open ? 'show' : ''}`} id="nav">
            <ul className="navbar-nav me-auto">
              <li className="nav-item"><NavLink end to="/" className={link}>Dashboard</NavLink></li>
              <li className="nav-item"><NavLink to="/assignments" end className={link}>Assignments</NavLink></li>
              {isFaculty && <li className="nav-item"><NavLink to="/assignments/new" className={link}>New assignment</NavLink></li>}
              {isFaculty && <li className="nav-item"><NavLink to="/audit" className={link}>Activity log</NavLink></li>}
              {isFaculty && <li className="nav-item"><NavLink to="/faculty/new" className={link}>Add faculty</NavLink></li>}
            </ul>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <Link to="/notifications" className="btn btn-outline-secondary btn-sm position-relative" aria-label={`Notifications, ${unread} unread`}>
                🔔{unread > 0 && <span className="badge text-bg-danger ms-1">{unread}</span>}
              </Link>
              <button className="btn btn-outline-secondary btn-sm" onClick={toggle} aria-label="Toggle dark or light mode">
                {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
              </button>
              <span className="small text-body-secondary">{user.name} <span className="badge text-bg-secondary">{user.role}</span></span>
              <button className="btn btn-sm btn-outline-danger" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
            </div>
          </div>
        </div>
      </nav>
      <main id="main" className="container py-4" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
