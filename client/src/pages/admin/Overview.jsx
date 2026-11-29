import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/StatCard.jsx';
import Spinner from '../../components/Spinner.jsx';
import Thumb from '../../components/Thumb.jsx';
import { getAdminStats } from '../../services/api';

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    getAdminStats().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <div className="empty">
        <h3>Could not load the dashboard</h3>
        <p>{error}</p>
        <button className="btn btn-primary btn-sm" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <div className="center-fill"><Spinner large dark /></div>;

  const { stats, recent } = data;
  return (
    <>
      <div className="page-head"><h1>Overview</h1></div>
      <div className="stats">
        <StatCard label="Total students" value={stats.total} />
        <StatCard label="Male students" value={stats.male} />
        <StatCard label="Female students" value={stats.female} />
        <StatCard label="Registered today" value={stats.today} gold />
      </div>
      <div className="stats" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
        <StatCard label="Junior secondary (JSS1 to JSS3)" value={stats.junior} />
        <StatCard label="Senior secondary (SS1 to SS3)" value={stats.senior} />
      </div>

      <h2 style={{ fontSize: '1.4rem' }}>Recent registrations</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Photo</th><th>Name</th><th>Registration ID</th><th>Class</th><th>Registered</th></tr></thead>
          <tbody>
            {recent.length === 0 ? (
              <tr><td colSpan="5"><div className="empty"><h3>No registrations yet</h3><p>New student registrations will appear here.</p></div></td></tr>
            ) : recent.map((s) => (
              <tr key={s.id}>
                <td><Thumb url={s.passportUrl} /></td>
                <td><Link to={`/admin/students/${s.id}`}>{s.firstName} {s.surname}</Link></td>
                <td className="id-reg">{s.registrationNumber}</td>
                <td>{s.className}</td>
                <td>{new Date(s.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
