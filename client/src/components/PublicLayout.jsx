import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function PublicLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <>
      <header className="site-header">
        <div className="container bar">
          <Link to="/" className="brand"><span className="brand-mark">S</span>Student Portal</Link>
          <nav className="nav" aria-label="Main">
            {!profile && (
              <>
                <NavLink to="/login">Student login</NavLink>
                <NavLink to="/admin/login">Admin</NavLink>
                <Link to="/register" className="btn btn-gold btn-sm">Register</Link>
              </>
            )}
            {profile?.role === 'student' && <NavLink to="/student">My record</NavLink>}
            {profile?.role === 'admin' && <NavLink to="/admin">Dashboard</NavLink>}
            {profile && <button className="btn btn-gold btn-sm" onClick={handleSignOut}>Sign out</button>}
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <div className="container bar">
          <span>© {new Date().getFullYear()} Student Management Portal</span>
          <span>Records are visible only to the student and school administrators.</span>
        </div>
      </footer>
    </>
  );
}
