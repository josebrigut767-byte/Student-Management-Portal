import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Field from '../../components/Field.jsx';
import PassportUpload from '../../components/PassportUpload.jsx';
import Spinner from '../../components/Spinner.jsx';
import { useToast } from '../../components/ToastProvider.jsx';
import { CLASSES, GENDERS } from '../../utils/constants';
import { validatePhone, validatePassport } from '../../utils/validators';
import { getStudent, updateStudent, deleteStudent, ApiError } from '../../services/api';

function EditForm({ student, onSaved, onCancel }) {
  const [f, setF] = useState({
    firstName: student.firstName, surname: student.surname, address: student.address,
    phone: student.phone, gender: student.gender, className: student.className,
  });
  const [passport, setPassport] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (e) => {
    setF((x) => ({ ...x, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!f.firstName.trim()) found.firstName = 'First name is required.';
    if (!f.surname.trim()) found.surname = 'Surname is required.';
    if (f.address.trim().length < 8) found.address = 'Enter the full home address.';
    const ph = validatePhone(f.phone);
    if (ph) found.phone = ph;
    if (passport) {
      const pp = validatePassport(passport);
      if (pp) found.passport = pp;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const { student: updated } = await updateStudent(student.id, { ...f, passport });
      toast.success('Student record updated.');
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length) setErrors(err.details);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h3>Edit student</h3>
      <div className="grid-2">
        <Field id="firstName" label="First name" value={f.firstName} onChange={set} error={errors.firstName} />
        <Field id="surname" label="Surname" value={f.surname} onChange={set} error={errors.surname} />
      </div>
      <Field id="address" as="textarea" label="Home address" value={f.address} onChange={set} error={errors.address} />
      <Field id="phone" type="tel" label="Phone number" value={f.phone} onChange={set} error={errors.phone} />
      <div className="grid-2">
        <Field id="gender" as="select" label="Gender" value={f.gender} onChange={set} error={errors.gender}>
          {GENDERS.map((g) => <option key={g}>{g}</option>)}
        </Field>
        <Field id="className" as="select" label="Class" value={f.className} onChange={set} error={errors.className}>
          {CLASSES.map((c) => <option key={c}>{c}</option>)}
        </Field>
      </div>
      <PassportUpload file={passport} error={errors.passport} onChange={(file, problem) => { setPassport(problem ? null : file); setErrors((er) => ({ ...er, passport: problem })); }} />
      <p className="muted" style={{ fontSize: '.8rem', marginTop: '-.4rem' }}>Leave the photo empty to keep the current one.</p>
      <div className="row-actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? <><Spinner /> Saving</> : 'Save changes'}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function StudentDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [student, setStudent] = useState(null);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const editing = params.get('edit') === '1';

  useEffect(() => {
    setStudent(null);
    setError('');
    getStudent(id).then(({ student: s }) => setStudent(s)).catch((e) => setError(e.message));
  }, [id]);

  const setEditing = (on) => setParams(on ? { edit: '1' } : {}, { replace: true });

  const remove = async () => {
    setConfirmOpen(false);
    try {
      await deleteStudent(id);
      toast.success('Student record deleted.');
      navigate('/admin/students', { replace: true });
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (error) {
    return <div className="empty"><h3>Student not found</h3><p>{error}</p><Link className="btn btn-primary btn-sm" to="/admin/students">Back to students</Link></div>;
  }
  if (!student) return <div className="center-fill"><Spinner large dark /></div>;

  return (
    <>
      <p><Link to="/admin/students">← All students</Link></p>
      <div className="dash" style={{ maxWidth: 760 }}>
        <div className="card">
          <div className="dash-head">
            {student.passportUrl ? <img className="avatar big" src={student.passportUrl} alt={`${student.firstName} ${student.surname}`} /> : <div className="avatar big" />}
            <div>
              <h1 style={{ fontSize: '2rem', marginBottom: '.3rem' }}>{student.firstName} {student.surname}</h1>
              <p style={{ margin: '0 0 .5rem' }}>Registration ID: <b className="id-reg">{student.registrationNumber}</b></p>
              <span className="badge">{student.className}</span>
            </div>
          </div>
          <dl className="detail-grid" style={{ marginTop: '1.4rem' }}>
            <div><dt>Gender</dt><dd>{student.gender}</dd></div>
            <div><dt>Phone</dt><dd>{student.phone}</dd></div>
            <div><dt>Registered</dt><dd>{new Date(student.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd></div>
            <div style={{ gridColumn: '1 / -1' }}><dt>Address</dt><dd>{student.address}</dd></div>
          </dl>
          {!editing && (
            <div className="row-actions" style={{ marginTop: '1.4rem' }}>
              <button className="btn btn-primary btn-sm" onClick={() => setEditing(true)}>Edit student</button>
              <button className="btn btn-danger btn-sm" onClick={() => setConfirmOpen(true)}>Delete student</button>
            </div>
          )}
        </div>

        {editing && <EditForm student={student} onSaved={(s) => { setStudent(s); setEditing(false); }} onCancel={() => setEditing(false)} />}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        danger
        title="Delete this student?"
        message={`${student.firstName} ${student.surname} (${student.registrationNumber}) will be permanently deleted, including their photograph and login account. This cannot be undone.`}
        confirmLabel="Delete student"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={remove}
      />
    </>
  );
}
