import Field from './Field';
import FormActions from './FormActions';
import { LIMITS, countErrors } from '../lib/cv';
import '../styles/general.css';

export default function GeneralSection({ saved, draft, editing, errors, onEdit, onChange, onSave, onCancel }) {
  if (!editing) {
    return (
      <header className="general">
        <div className="name-row">
          <h1>{saved.name}</h1>
          <button type="button" className="text" id="general-edit" onClick={onEdit} aria-label="Edit name and contact details">
            Edit
          </button>
        </div>
        {(saved.email || saved.phone) && (
          <p className="contact">
            {saved.email && <span>{saved.email}</span>}
            {saved.phone && <span>{saved.phone}</span>}
          </p>
        )}
      </header>
    );
  }

  const set = (field) => (value) => onChange({ ...draft, [field]: value });
  return (
    <header className="general">
      <h1>{saved.name || 'Your CV'}</h1>
      <form
        className="panel"
        method="post"
        noValidate
        aria-label="Name and contact details"
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <Field id="general-name" label="Full name" value={draft.name} onChange={set('name')} error={errors.name} autoComplete="name" maxLength={LIMITS.name + 20} />
        <div className="pair">
          <Field id="general-email" label="Email" type="email" value={draft.email} onChange={set('email')} error={errors.email} autoComplete="email" maxLength={LIMITS.short * 2} />
          <Field id="general-phone" label="Phone" type="tel" value={draft.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" inputMode="tel" maxLength={30} />
        </div>
        <FormActions errorCount={countErrors(errors)} onCancel={onCancel} />
      </form>
    </header>
  );
}
