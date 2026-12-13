export default function Spinner({ large = false, dark = false, label = 'Loading' }) {
  return <span className={`spinner${large ? ' lg' : ''}${dark ? ' dark' : ''}`} role="status" aria-label={label} />;
}
