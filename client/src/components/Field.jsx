// Labelled form control with inline error text.
export default function Field({ id, label, error, hint, as = 'input', children, ...props }) {
  const Tag = as;
  const cls = as === 'select' ? 'select' : as === 'textarea' ? 'textarea' : 'input';
  return (
    <div className={`field${error ? ' invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} name={id} className={cls} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...props}>
        {children}
      </Tag>
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span id={`${id}-err`} className="error-text">{error}</span>}
    </div>
  );
}
