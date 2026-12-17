import '../styles/field.css';

export default function Field({ id, label, value, onChange, error, as = 'input', className = '', ...rest }) {
  const errorId = `${id}-error`;
  const Tag = as;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Tag
        id={id}
        className={error ? 'control bad' : 'control'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error && (
        <p className="error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
