import FormActions from './FormActions';
import { countErrors } from '../lib/cv';
import '../styles/entries.css';

// One section of the CV made of entries, such as schools or jobs.
// It shows the saved list, or the draft list as a form while editing.
export default function EntriesSection({
  id,
  title,
  noun,
  emptyText,
  saved,
  draft,
  editing,
  errors,
  onEdit,
  onAdd,
  onRemove,
  onChange,
  onSave,
  onCancel,
  renderItem,
  renderFields,
}) {
  const headingId = `${id}-heading`;

  if (!editing) {
    return (
      <section aria-labelledby={headingId}>
        <div className="section-head">
          <h2 id={headingId}>{title}</h2>
          {saved.length > 0 && (
            <button type="button" className="text" id={`${id}-edit`} onClick={onEdit} aria-label={`Edit ${title.toLowerCase()}`}>
              Edit
            </button>
          )}
        </div>
        {saved.length === 0 ? (
          <>
            <p className="empty">{emptyText}</p>
            <button type="button" className="secondary" id={`${id}-start`} onClick={onEdit}>
              Add a {noun}
            </button>
          </>
        ) : (
          <ul className="items">{saved.map((entry) => <li key={entry.id}>{renderItem(entry)}</li>)}</ul>
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby={headingId}>
      <div className="section-head">
        <h2 id={headingId}>{title}</h2>
      </div>
      <form
        method="post"
        noValidate
        aria-labelledby={headingId}
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        {draft.length === 0 && <p className="empty">Nothing here. Save to leave this section empty.</p>}
        {draft.map((entry, index) => (
          <fieldset className="panel" key={entry.id}>
            <legend className="visually-hidden">
              {noun} {index + 1} of {draft.length}
            </legend>
            {renderFields(entry, (next) => onChange(entry.id, next), errors[entry.id] || {})}
            <button type="button" className="text remove" onClick={() => onRemove(entry.id)}>
              Remove this {noun}
            </button>
          </fieldset>
        ))}
        <FormActions
          errorCount={countErrors(errors)}
          onCancel={onCancel}
          extra={
            <button type="button" className="secondary" id={`${id}-add`} onClick={onAdd}>
              Add a {noun}
            </button>
          }
        />
      </form>
    </section>
  );
}
