import { useEffect, useState } from 'react';
import Field from '../../components/Field.jsx';
import PassportUpload from '../../components/PassportUpload.jsx';
import Spinner from '../../components/Spinner.jsx';
import { useToast } from '../../components/ToastProvider.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { supabase } from '../../lib/supabaseClient';
import { getMyRecord, updateMyRecord, ApiError } from '../../services/api';
import { validatePhone, validatePassport, validatePassword } from '../../utils/validators';

function ProfileCard({ record }) {
  const registered = new Date(record.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' });
  return (
    <div className="card">
      <div className="dash-head">
        {record.passportUrl ? <img className="avatar big" src={record.passportUrl} alt={`${record.firstName} ${record.surname}`} /> : <div className="avatar big" />}
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '.3rem' }}>{record.firstName} {record.surname}</h1>
          <p style={{ margin: '0 0 .5rem' }}>Registration ID: <b className="id-reg">{record.registrationNumber}</b></p>
          <span className="badge">{record.className}</span>
        </div>
      </div>
      <dl className="detail-grid" style={{ marginTop: '1.4rem' }}>
        <div><dt>Gender</dt><dd>{record.gender}</dd></div>
        <div><dt>Phone</dt><dd>{record.phone}</dd></div>
        <div><dt>Registered</dt><dd>{registered}</dd></div>
        <div style={{ gridColumn: '1 / -1' }}><dt>Address</dt><dd>{record.address}</dd></div>
      </dl>
    </div>
  );
}

function EditDetails({ record, onSaved }) {
  const [address, setAddress] = useState(record.address);
  const [phone, setPhone] = useState(record.phone);
  const [passport, setPassport] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const dirty = address !== record.address || phone !== record.phone || !!passport;

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (address.trim().length < 8) found.address = 'Enter the full home address.';
    const ph = validatePhone(phone);
    if (ph) found.phone = ph;
    if (passport) {
      const pp = validatePassport(passport);
      if (pp) found.passport = pp;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const { student } = await updateMyRecord({ address, phone, passport });
      onSaved(student);
      setAddress(student.address);
      setPhone(student.phone);
      setPassport(null);
      toast.success('Your details have been updated.');
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length) setErrors(err.details);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>Update my details</h3>
      <p className="muted" style={{ fontSize: '.9rem' }}>
        You can change your address, phone number and photograph. To change your name, gender or class, contact the school office.
      </p>
      <Field id="address" as="textarea" label="Home address" value={address} onChange={(e) => setAddress(e.target.value)} error={errors.address} />
      <Field id="phone" type="tel" label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
      <PassportUpload file={passport} error={errors.passport} onChange={(file, problem) => { setPassport(problem ? null : file); setErrors((er) => ({ ...er, passport: problem })); }} />
      <p className="hint muted" style={{ fontSize: '.8rem', marginTop: '-.4rem' }}>Leave the photo empty to keep your current one.</p>
      <button className="btn btn-primary" disabled={busy || !dirty}>{busy ? <><Spinner /> Saving</> : 'Save changes'}</button>
    </form>
  );
}

function ChangePassword() {
  const { profile } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.current) found.current = 'Enter your current password.';
    const pw = validatePassword(form.next);
    if (pw) found.next = pw;
    else if (form.next === form.current) found.next = 'Choose a password different from your current one.';
    if (form.confirm !== form.next) found.confirm = 'Passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      // Re-check the current password before allowing a change
      const { error: checkError } = await supabase.auth.signInWithPassword({ email: profile.email, password: form.current });
      if (checkError) {
        setErrors({ current: 'Current password is incorrect.' });
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: form.next });
      if (error) {
        toast.error(error.message);
        return;
      }
      setForm({ current: '', next: '', confirm: '' });
      toast.success('Your password has been changed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>Change password</h3>
      <Field id="current" type="password" label="Current password" autoComplete="current-password" value={form.current} onChange={set} error={errors.current} />
      <div className="grid-2">
        <Field id="next" type="password" label="New password" autoComplete="new-password" value={form.next} onChange={set} error={errors.next} hint="At least 8 characters with a letter and a number." />
        <Field id="confirm" type="password" label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={set} error={errors.confirm} />
      </div>
      <button className="btn btn-primary" disabled={busy}>{busy ? <><Spinner /> Updating</> : 'Change password'}</button>
    </form>
  );
}

export default function StudentDashboard() {
  const [record, setRecord] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    getMyRecord().then(({ student }) => setRecord(student)).catch((e) => setLoadError(e.message));
  }, []);

  if (loadError) {
    return <div className="center-fill"><div style={{ textAlign: 'center' }}><h2>Could not load your record</h2><p className="muted">{loadError}</p></div></div>;
  }
  if (!record) return <div className="center-fill"><Spinner large dark /></div>;

  return (
    <div className="page-narrow">
      <div className="form-shell dash">
        <ProfileCard record={record} />
        <EditDetails record={record} onSaved={setRecord} />
        <ChangePassword />
      </div>
    </div>
  );
}
