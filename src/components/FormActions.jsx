export default function FormActions({ errorCount, onCancel, extra }) {
  return (
    <div className="actions">
      <button type="submit" className="primary">
        Save
      </button>
      {extra}
      {onCancel && (
        <button type="button" className="text" onClick={onCancel}>
          Cancel
        </button>
      )}
      <p className="summary" role="status">
        {errorCount > 0 ? `${errorCount} ${errorCount === 1 ? 'thing' : 'things'} to fix` : ''}
      </p>
    </div>
  );
}
