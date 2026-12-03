import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../api/axios.js';
import { deleteProduct, getProducts } from '../../hooks/productapihooks.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Loader from '../../components/Loader.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import ProductForm from './ProductForm.jsx';
import ProductTable from './ProductTable.jsx';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;

export default function ProductsTab({ brands, categories, onAddBrand, onAddCategory }) {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    const loadProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await getProducts({ status: 'all', search: query, page, limit: PAGE_SIZE });
        if (ignore) return;
        setItems(result.items);
        setTotal(result.total);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    loadProducts();
    return () => {
      ignore = true;
    };
  }, [query, page]);

  // Local state is patched directly - no refetch after create / edit / delete.
  const handleSaved = useCallback(
    (saved, isEdit) => {
      if (isEdit) {
        setItems((current) => current.map((p) => (p.id === saved.id ? saved : p)));
        setEditing(null);
        toast.success('Product updated');
      } else {
        toast.success(`Product created with SKU ${saved.sku}`);
        if (page === 1 && !query) {
          setItems((current) => [saved, ...current].slice(0, PAGE_SIZE));
          setTotal((count) => count + 1);
        } else {
          // The new product may not belong on this page / filter, so show the unfiltered first page.
          setSearch('');
          setQuery('');
          setPage(1);
        }
      }
    },
    [toast, page, query]
  );

  const handleEdit = useCallback((product) => {
    setEditing(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAskDelete = useCallback((product) => setPendingDelete(product), []);

  const confirmDelete = async () => {
    const product = pendingDelete;
    const index = itemsRef.current.findIndex((p) => p.id === product.id);
    setPendingDelete(null);

    // Optimistic: remove the row now, put it back if the server refuses.
    setItems((current) => current.filter((p) => p.id !== product.id));
    setTotal((count) => count - 1);
    setEditing((current) => (current?.id === product.id ? null : current));

    try {
      await deleteProduct(product.id);
      toast.success(`Deleted "${product.name}"`);
      // Deleted the last row of a later page: step back so the table is not left empty.
      if (itemsRef.current.length === 0) setPage((current) => Math.max(current - 1, 1));
    } catch (err) {
      setItems((current) => {
        const next = [...current];
        next.splice(Math.min(Math.max(index, 0), next.length), 0, product);
        return next;
      });
      setTotal((count) => count + 1);
      toast.error(`Could not delete "${product.name}": ${getErrorMessage(err)}`);
    }
  };

  return (
    <>
      <ProductForm
        product={editing}
        brands={brands}
        categories={categories}
        onAddBrand={onAddBrand}
        onAddCategory={onAddCategory}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />

      <section className="admin-section" aria-labelledby="products-heading">
        <div className="section-head">
          <h2 id="products-heading">All products <span className="muted">({total})</span></h2>
          <input
            type="search"
            className="table-search"
            aria-label="Search products by name or SKU"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && <div className="alert" role="alert">{error}</div>}
        {loading && items.length === 0 && <Loader label="Loading products..." />}
        {!loading && !error && items.length === 0 && (
          <EmptyState title="No products yet">Use the form above to add your first product.</EmptyState>
        )}
        {items.length > 0 && (
          <ProductTable items={items} editingId={editing?.id} onEdit={handleEdit} onDelete={handleAskDelete} />
        )}

        {pages > 1 && (
          <div className="pagination">
            <button type="button" className="btn btn-outline" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span className="muted">Page {page} of {pages}</span>
            <button type="button" className="btn btn-outline" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete product?"
        message={pendingDelete ? `"${pendingDelete.name}" (${pendingDelete.sku}) will be permanently removed, including its image.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
