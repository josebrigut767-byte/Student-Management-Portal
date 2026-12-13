import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

// Frontend gate for convenience. The real protection is on the server and in Supabase RLS.
export default function RequireRole({ role, children }) {
  const { loading, session, profile, profileError, retry } = useAuth();
  const location = useLocation();

  if (loading) return <div className="center-fill"><Spinner large dark /></div>;
  if (!session) return <Navigate to={role === 'admin' ? '/admin/login' : '/login'} state={{ from: location }} replace />;
  if (profileError) {
    return (
      <div className="center-fill">
        <div style={{ textAlign: 'center' }}>
          <h2>Could not load your account</h2>
          <p className="muted">The server did not respond. Check your connection and try again.</p>
          <button className="btn btn-primary" onClick={retry}>Try again</button>
        </div>
      </div>
    );
  }
  if (!profile) return <div className="center-fill"><Spinner large dark /></div>;
  if (profile.role !== role) return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;
  return children;
}
