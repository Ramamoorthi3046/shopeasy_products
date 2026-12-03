import { useState } from 'react';
import { getErrorMessage } from '../../api/axios.js';

// Inline "+ New" control next to a dropdown: creates a brand/category without leaving the form.
export default function QuickAdd({ label, onAdd, onAdded }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const close = () => {
    setOpen(false);
    setName('');
    setError('');
  };

  const submit = async () => {
    if (name.trim().length < 2) return setError(`${label} name must be at least 2 characters`);
    setPending(true);
    setError('');
    try {
      const created = await onAdd(name.trim());
      onAdded(created);
      close();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
    return undefined;
  };

  if (!open) {
    return (
      <button type="button" className="link-button" onClick={() => setOpen(true)}>
        + New {label.toLowerCase()}
      </button>
    );
  }

  return (
    <div className="quick-add">
      <div className="quick-add-row">
        <input
          aria-label={`New ${label.toLowerCase()} name`}
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
            if (e.key === 'Escape') close();
          }}
          autoFocus
        />
        <button type="button" className="btn btn-small" disabled={pending} onClick={submit}>Add</button>
        <button type="button" className="btn btn-small btn-outline" onClick={close}>Cancel</button>
      </div>
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
