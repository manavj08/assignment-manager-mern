import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Assignments from './pages/Assignments.jsx';
import AssignmentForm from './pages/AssignmentForm.jsx';
import AssignmentDetail from './pages/AssignmentDetail.jsx';
import Notifications from './pages/Notifications.jsx';
import AuditLog from './pages/AuditLog.jsx';
import AddFaculty from './pages/AddFaculty.jsx';
import { NotFound, Forbidden } from './pages/ErrorPages.jsx';

// Shows the 403 page when the logged-in role is not allowed.
const Role = ({ allow, children }) => {
  const { user } = useAuth();
  return allow.includes(user.role) ? children : <Forbidden />;
};

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="text-center mt-5" role="status">Loading…</div>;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/assignments/new" element={<Role allow={['faculty']}><AssignmentForm /></Role>} />
        <Route path="/assignments/:id/edit" element={<Role allow={['faculty']}><AssignmentForm /></Role>} />
        <Route path="/assignments/:id" element={<AssignmentDetail />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/audit" element={<Role allow={['faculty']}><AuditLog /></Role>} />
        <Route path="/faculty/new" element={<Role allow={['faculty']}><AddFaculty /></Role>} />
        <Route path="/403" element={<Forbidden />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
