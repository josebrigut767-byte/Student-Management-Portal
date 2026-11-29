import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/ToastProvider.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateEmail } from '../utils/validators';

export default function StudentLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const { signIn, profile, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  if (!loading && profile) return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;

  const set = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    const em = validateEmail(form.email);
    if (em) found.email = em;
    if (!form.password) found.password = 'Password is required.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await signIn(form.email, form.password, 'student');
      const from = location.state?.from?.pathname;
      navigate(from && from.startsWith('/student') ? from : '/student', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1 style={{ fontSize: '1.9rem' }}>Student sign in</h1>
        <p className="muted">Use the email and password you registered with.</p>
        <Field id="email" type="email" label="Email address" autoComplete="email" value={form.email} onChange={set} error={errors.email} />
        <Field id="password" type="password" label="Password" autoComplete="current-password" value={form.password} onChange={set} error={errors.password} />
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <Spinner /> : 'Sign in'}</button>
        <p className="muted" style={{ marginTop: '1rem', marginBottom: 0 }}>New here? <Link to="/register">Register as a student</Link></p>
      </form>
    </div>
  );
}
