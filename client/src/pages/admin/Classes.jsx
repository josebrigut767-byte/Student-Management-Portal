import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Spinner from '../../components/Spinner.jsx';
import { CLASSES } from '../../utils/constants';
import { getAdminStats } from '../../services/api';

export default function Classes() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    getAdminStats().then((d) => setStats(d.stats)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) {
    return <div className="empty"><h3>Could not load classes</h3><p>{error}</p><button className="btn btn-primary btn-sm" onClick={load}>Try again</button></div>;
  }
  if (!stats) return <div className="center-fill"><Spinner large dark /></div>;

  return (
    <>
      <div className="page-head"><h1>Classes</h1></div>
      <div className="class-grid">
        {CLASSES.map((c) => {
          const n = stats.byClass?.[c] || 0;
          return (
            <Link key={c} to={`/admin/students?class=${c}`} className="class-tile">
              <b>{c}</b>
              <span className="muted">{n} student{n === 1 ? '' : 's'}. View class list</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
