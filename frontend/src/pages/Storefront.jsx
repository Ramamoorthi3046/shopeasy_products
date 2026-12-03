import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import { getFacets, getProducts } from '../hooks/productapihooks.jsx';
import EmptyState from '../components/EmptyState.jsx';
import FilterSidebar from '../components/FilterSidebar.jsx';
import Loader from '../components/Loader.jsx';
import ProductCard from '../components/ProductCard.jsx';

const PAGE_SIZE = 6;
const SEARCH_DEBOUNCE_MS = 1000;
const NO_FACETS = { brands: [], categories: [], price: { min: 0, max: 0 } };

const SORTS = [
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

const asId = (value) => (/^\d+$/.test(value ?? '') ? value : '');
const asMoney = (value) => (/^\d+(\.\d{1,2})?$/.test(value ?? '') ? value : '');

// Filters live in the URL (?q=&brand=&category=&minPrice=&maxPrice=&sort=): shareable, and the back button just works.
const readFilters = (params) => {
  const sort = params.get('sort');
  return {
    search: params.get('q') ?? '',
    brand: asId(params.get('brand')),
    category: asId(params.get('category')),
    minPrice: asMoney(params.get('minPrice')),
    maxPrice: asMoney(params.get('maxPrice')),
    sort: SORTS.some((option) => option.value === sort) ? sort : 'newest',
  };
};

const URL_KEYS = { search: 'q', brand: 'brand', category: 'category', minPrice: 'minPrice', maxPrice: 'maxPrice', sort: 'sort' };

export default function Storefront() {
  const [params, setParams] = useSearchParams();
  const filterKey = params.toString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const filters = useMemo(() => readFilters(params), [filterKey]);

  const [facets, setFacets] = useState(NO_FACETS);
  const [searchText, setSearchText] = useState(filters.search);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sentinelRef = useRef(null);

  // The page counter belongs to one set of filters; a different filterKey implicitly starts again at page 1.
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const updateFilters = useCallback(
    (changes) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([name, value]) => {
            const key = URL_KEYS[name];
            if (!value || (name === 'sort' && value === 'newest')) next.delete(key);
            else next.set(key, value);
          });
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const clearFilters = () => {
    setParams({}, { replace: true });
    setSearchText('');
  };

  useEffect(() => {
    let ignore = false;
    const loadFacets = async () => {
      try {
        const result = await getFacets();
        if (!ignore) setFacets(result);
      } catch {
        // The sidebar is an enhancement; the grid still works without it.
      }
    };
    loadFacets();
    return () => {
      ignore = true;
    };
  }, []);

  // Debounce typing into the URL; follow the URL when it changes elsewhere (clear all, back button).
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchText.trim();
      if (trimmed !== filters.search) updateFilters({ search: trimmed });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, updateFilters]);

  useEffect(() => {
    setSearchText((current) => (current.trim() === filters.search ? current : filters.search));
  }, [filters.search]);

  useEffect(() => {
    let ignore = false;
    const loadProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await getProducts({ ...filters, limit: PAGE_SIZE, page });
        if (ignore) return;
        setItems((current) => (page === 1 ? result.items : [...current, ...result.items]));
        setPages(result.pages);
        setTotal(result.total);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    loadProducts();

    // A newer request replaced this one, so its answer is thrown away.
    return () => {
      ignore = true;
    };
  }, [filters, page]);

  const hasMore = page < pages;

  // Load the next page when the sentinel below the grid scrolls into view.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || error) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setPageState({ key: filterKey, page: page + 1 });
      },
      { rootMargin: '300px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, error, items.length, filterKey, page]);

  const activeCount = [filters.search, filters.brand, filters.category, filters.minPrice || filters.maxPrice].filter(Boolean).length;
  const refreshing = loading && page === 1;
  const summary = error ? '' : refreshing && items.length === 0 ? 'Loading…' : `${items.length} of ${total} loaded`;

  return (
    <section className="shop">
      <header className="shop-head">
        <p className="eyebrow">The collection</p>
        <h1>Shop the catalogue</h1>
        <p className="muted" aria-live="polite">{summary}</p>
      </header>

      <div className="shop-layout">
        <FilterSidebar facets={facets} filters={filters} activeCount={activeCount} onChange={updateFilters} onClear={clearFilters} />

        <div className="shop-results">
          <div className="toolbar">
            <label className="search-field">
              <span className="sr-only">Search products</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
              <input
                type="search"
                placeholder="Search products by name or SKU…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </label>
            <label className="sort-field">
              <span className="sr-only">Sort products</span>
              <select value={filters.sort} onChange={(e) => updateFilters({ sort: e.target.value })}>
                {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </div>

          {error && <div className="alert" role="alert">{error}</div>}
          {!loading && !error && items.length === 0 && (
            <EmptyState title="No products found">
              {activeCount > 0 ? (
                <>Try a different search or <button type="button" className="link-button" onClick={clearFilters}>clear the filters</button>.</>
              ) : (
                'Check back soon.'
              )}
            </EmptyState>
          )}

          <div className={refreshing && items.length > 0 ? 'grid is-refreshing' : 'grid'}>
            {items.map((product) => <ProductCard key={product.id} product={product} from={filterKey ? `?${filterKey}` : ''} />)}
          </div>

          {loading && <Loader label="Loading products…" />}
          {hasMore && <div ref={sentinelRef} className="sentinel" aria-hidden="true" />}
          {!loading && !hasMore && items.length > 0 && <p className="center muted end-note">You have reached the end of the collection.</p>}
        </div>
      </div>
    </section>
  );
}
