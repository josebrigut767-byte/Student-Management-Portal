import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const close = () => setOpen(false);

  return (
    <div className="admin">
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="brand"><span className="brand-mark">S</span>Admin</div>
        <nav aria-label="Admin">
          <NavLink to="/admin" end onClick={close}>Overview</NavLink>
          <NavLink to="/admin/students" onClick={close}>Students</NavLink>
          <NavLink to="/admin/classes" onClick={close}>Classes</NavLink>
        </nav>
        <div className="spacer" />
        <button className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }} onClick={() => setConfirmOut(true)}>Sign out</button>
      </aside>

      <div className="admin-main">
        <div className="admin-top">
          <button className="btn btn-ghost btn-sm menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Toggle navigation">Menu</button>
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>Student Management Portal</strong>
          <span className="muted" style={{ fontSize: '.9rem' }}>{profile?.email}</span>
        </div>
        <div className="admin-content"><Outlet /></div>
      </div>

      <ConfirmDialog
        open={confirmOut}
        title="Sign out?"
        message="You will need to sign in again to manage student records."
        confirmLabel="Sign out"
        onCancel={() => setConfirmOut(false)}
        onConfirm={async () => { setConfirmOut(false); await signOut(); navigate('/admin/login'); }}
      />
    </div>
  );
}
