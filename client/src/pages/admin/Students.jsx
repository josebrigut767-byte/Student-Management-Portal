import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Spinner from '../../components/Spinner.jsx';
import Thumb from '../../components/Thumb.jsx';
import { useToast } from '../../components/ToastProvider.jsx';
import { CLASSES, GENDERS } from '../../utils/constants';
import { listStudents, deleteStudent, downloadStudentsCsv } from '../../services/api';

const PAGE_SIZE = 15;

export default function Students() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const cls = CLASSES.includes(params.get('class')) ? params.get('class') : '';
  const gender = GENDERS.includes(params.get('gender')) ? params.get('gender') : '';
  const page = Math.max(parseInt(params.get('page') || '1', 10) || 1, 1);

  const [searchInput, setSearchInput] = useState(search);
  const [state, setState] = useState({ loading: true, error: '', students: [], pagination: null });
  const [toDelete, setToDelete] = useState(null);
  const [exporting, setExporting] = useState(false);
  const reqId = useRef(0);
  const toast = useToast();

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page'); // any filter change goes back to page 1
    setParams(next, { replace: true });
  };

  // Search as you type, after a short pause
  useEffect(() => {
    const t = setTimeout(() => { if (searchInput.trim() !== search) update({ search: searchInput.trim() }); }, 350);
    return () => clearTimeout(t);
  }, [searchInput]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    return listStudents({ search, class: cls, gender, page, limit: PAGE_SIZE })
      .then((d) => id === reqId.current && setState({ loading: false, error: '', students: d.students, pagination: d.pagination }))
      .catch((e) => id === reqId.current && setState((s) => ({ ...s, loading: false, error: e.message })));
  }, [search, cls, gender, page]);
  useEffect(() => { load(); }, [load]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadStudentsCsv({ search, class: cls, gender });
      toast.success('Export downloaded.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setExporting(false);
    }
  };

  const confirmDelete = async () => {
    const s = toDelete;
    setToDelete(null);
    try {
      await deleteStudent(s.id);
      toast.success(`${s.firstName} ${s.surname} was deleted.`);
      if (state.students.length === 1 && page > 1) update({ page: String(page - 1) });
      else load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const { students, pagination, loading, error } = state;
  return (
    <>
      <div className="page-head">
        <h1>Students</h1>
        <button className="btn btn-gold btn-sm" onClick={exportCsv} disabled={exporting}>
          {exporting ? <Spinner /> : 'Export CSV'}
        </button>
      </div>

      <div className="toolbar">
        <input className="input" type="search" placeholder="Search by name or registration ID" aria-label="Search students" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        <select className="select" aria-label="Filter by class" value={cls} onChange={(e) => update({ class: e.target.value })}>
          <option value="">All classes</option>
          {CLASSES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="select" aria-label="Filter by gender" value={gender} onChange={(e) => update({ gender: e.target.value })}>
          <option value="">All genders</option>
          {GENDERS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Photo</th><th>Name</th><th>Registration ID</th><th>Class</th><th>Gender</th><th>Phone</th><th>Actions</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="7"><div className="center-fill"><Spinner dark /></div></td></tr>}
            {!loading && error && (
              <tr><td colSpan="7"><div className="empty"><h3>Could not load students</h3><p>{error}</p><button className="btn btn-primary btn-sm" onClick={load}>Try again</button></div></td></tr>
            )}
            {!loading && !error && students.length === 0 && (
              <tr><td colSpan="7"><div className="empty"><h3>No students found</h3><p>{search || cls || gender ? 'Try a different search or clear the filters.' : 'Registered students will be listed here.'}</p></div></td></tr>
            )}
            {!loading && !error && students.map((s) => (
              <tr key={s.id}>
                <td><Thumb url={s.passportUrl} /></td>
                <td><Link to={`/admin/students/${s.id}`}>{s.firstName} {s.surname}</Link></td>
                <td className="id-reg">{s.registrationNumber}</td>
                <td>{s.className}</td>
                <td>{s.gender}</td>
                <td>{s.phone}</td>
                <td>
                  <div className="row-actions">
                    <Link className="btn btn-ghost btn-sm" to={`/admin/students/${s.id}`}>View</Link>
                    <Link className="btn btn-ghost btn-sm" to={`/admin/students/${s.id}?edit=1`}>Edit</Link>
                    <button className="btn btn-ghost btn-sm danger-text" onClick={() => setToDelete(s)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total > 0 && (
        <div className="pager">
          <span className="muted">{pagination.total} student{pagination.total === 1 ? '' : 's'}. Page {pagination.page} of {pagination.totalPages}</span>
          <div className="row-actions">
            <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
            <button className="btn btn-outline btn-sm" disabled={page >= pagination.totalPages} onClick={() => update({ page: String(page + 1) })}>Next</button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        danger
        title="Delete this student?"
        message={toDelete ? `${toDelete.firstName} ${toDelete.surname} (${toDelete.registrationNumber}) will be permanently deleted, including their photograph and login account. This cannot be undone.` : ''}
        confirmLabel="Delete student"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
