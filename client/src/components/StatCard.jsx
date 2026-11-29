export default function StatCard({ label, value, gold = false }) {
  return (
    <div className={`stat${gold ? ' gold' : ''}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}
