import { useState } from 'react';
import { getErrorMessage } from '../../api/axios.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export const sortByName = (rows) => [...rows].sort((a, b) => a.name.localeCompare(b.name));

// List + add / rename / delete for brands and categories. `api` supplies create, update and remove.
export default function LookupManager({ label, items, setItems, api }) {
  const toast = useToast();
  const lower = label.toLowerCase();
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [toDelete, setToDelete] = useState(null);

  const run = async (action) => {
    setPending(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleAdd = (e) => {
    e.preventDefault();
    return run(async () => {
      const created = await api.create(newName.trim());
      setItems((current) => sortByName([...current, created]));
      setNewName('');
      toast.success(`${label} added`);
    });
  };

  const handleRename = (id) =>
    run(async () => {
      const updated = await api.update(id, editName.trim());
      setItems((current) => sortByName(current.map((row) => (row.id === id ? updated : row))));
      setEditingId(null);
      toast.success(`${label} renamed`);
    });

  const handleDelete = async () => {
    const row = toDelete;
    setToDelete(null);
    await run(async () => {
      await api.remove(row.id);
      setItems((current) => current.filter((r) => r.id !== row.id));
      toast.success(`${label} deleted`);
    });
  };

  return (
    <section className="admin-section lookup" aria-label={`${label} management`}>
      <form className="lookup-add" onSubmit={handleAdd}>
        <input
          aria-label={`New ${lower} name`}
          placeholder={`New ${lower} name`}
          value={newName}
          maxLength={60}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className="btn" disabled={pending || newName.trim().length < 2}>Add {lower}</button>
      </form>

      {error && <div className="alert" role="alert">{error}</div>}
      {items.length === 0 && <EmptyState title={`No ${lower === 'category' ? 'categories' : `${lower}s`} yet`} />}

      <ul className="lookup-list">
        {items.map((row) => (
          <li key={row.id}>
            {editingId === row.id ? (
              <form
                className="lookup-edit"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRename(row.id);
                }}
              >
                <input aria-label={`Rename ${row.name}`} value={editName} maxLength={60} onChange={(e) => setEditName(e.target.value)} autoFocus />
                <button className="btn btn-small" disabled={pending || editName.trim().length < 2}>Save</button>
                <button type="button" className="btn btn-small btn-outline" onClick={() => setEditingId(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <span className="lookup-name">{row.name}</span>
                <span className="actions">
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    onClick={() => {
                      setEditingId(row.id);
                      setEditName(row.name);
                      setError('');
                    }}
                  >
                    Rename
                  </button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => setToDelete(row)}>Delete</button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete ${lower}?`}
        message={toDelete ? `"${toDelete.name}" will be removed. This is blocked while products still use it.` : ''}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
