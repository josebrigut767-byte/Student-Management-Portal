import { useState } from 'react';
import { Link } from 'react-router-dom';
import Field from '../components/Field.jsx';
import PassportUpload from '../components/PassportUpload.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/ToastProvider.jsx';
import { CLASSES, GENDERS } from '../utils/constants';
import { validateRegistration } from '../utils/validators';
import { registerStudent, ApiError } from '../services/api';

const empty = { firstName: '', surname: '', address: '', phone: '', gender: '', className: '', email: '', password: '', confirmPassword: '', passport: null };

export default function Register() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // the saved student after success
  const toast = useToast();

  const set = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }));
  };

  const focusFirstError = () =>
    setTimeout(() => document.querySelector('.invalid input, .invalid select, .invalid textarea')?.focus(), 0);

  const submit = async (e) => {
    e.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('Please correct the highlighted fields.');
      focusFirstError();
      return;
    }
    setBusy(true);
    try {
      const { student } = await registerStudent(form);
      setDone(student);
      toast.success('Registration successful.');
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length) {
        setErrors(err.details);
        focusFirstError();
      }
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="page-narrow">
        <div className="form-shell">
          <div className="card">
            <div className="profile-top">
              {done.passportUrl ? <img className="avatar" src={done.passportUrl} alt={`${done.firstName} ${done.surname}`} /> : <div className="avatar" />}
              <div>
                <h1 style={{ fontSize: '1.8rem', marginBottom: '.2rem' }}>Registration complete</h1>
                <p style={{ margin: 0 }}>{done.firstName} {done.surname}, {done.className}</p>
              </div>
            </div>
            <div className="notice" style={{ marginTop: '1.2rem' }}>
              Your registration ID is <b className="id-reg">{done.registrationNumber}</b>. Keep it safe. You sign in with the email and password you just created.
            </div>
            <Link to="/login" className="btn btn-primary">Go to sign in</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <div className="form-shell">
        <h1 style={{ fontSize: '2.2rem' }}>Student registration</h1>
        <p className="muted">All fields are required. Already registered? <Link to="/login">Sign in</Link>.</p>

        <form className="card" onSubmit={submit} noValidate>
          <div className="form-section">
            <h3>Account</h3>
            <Field id="email" label="Email address" type="email" autoComplete="email" value={form.email} onChange={set} error={errors.email} />
            <div className="grid-2">
              <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set} error={errors.password} hint="At least 8 characters with a letter and a number." />
              <Field id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set} error={errors.confirmPassword} />
            </div>
          </div>

          <div className="form-section">
            <h3>Student details</h3>
            <div className="grid-2">
              <Field id="firstName" label="First name" autoComplete="given-name" value={form.firstName} onChange={set} error={errors.firstName} />
              <Field id="surname" label="Surname" autoComplete="family-name" value={form.surname} onChange={set} error={errors.surname} />
            </div>
            <Field id="address" as="textarea" label="Home address" value={form.address} onChange={set} error={errors.address} />
            <Field id="phone" type="tel" label="Phone number" autoComplete="tel" placeholder="e.g. 0803 123 4567" value={form.phone} onChange={set} error={errors.phone} />
            <div className="grid-2">
              <Field id="gender" as="select" label="Gender" value={form.gender} onChange={set} error={errors.gender}>
                <option value="">Select gender</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </Field>
              <Field id="className" as="select" label="Class" value={form.className} onChange={set} error={errors.className}>
                <option value="">Select class</option>
                {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Field>
            </div>
          </div>

          <div className="form-section">
            <h3>Passport photograph</h3>
            <PassportUpload
              file={form.passport}
              error={errors.passport}
              onChange={(file, problem) => {
                setForm((f) => ({ ...f, passport: problem ? null : file }));
                setErrors((er) => ({ ...er, passport: problem }));
              }}
            />
          </div>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? <><Spinner /> Registering</> : 'Create account and register'}
          </button>
        </form>
      </div>
    </div>
  );
}
