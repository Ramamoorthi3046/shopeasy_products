import { useEffect, useState } from 'react';
import { formatPrice } from '../utils/format.js';

function FacetGroup({ title, items, selected, onSelect }) {
  if (items.length === 0) return null;
  return (
    <fieldset className="facet">
      <legend>{title}</legend>
      <ul>
        {items.map((item) => {
          const active = String(item.id) === selected;
          return (
            <li key={item.id}>
              <button type="button" className={active ? 'facet-item active' : 'facet-item'} aria-pressed={active} onClick={() => onSelect(active ? '' : String(item.id))}>
                <span>{item.name}</span>
                <span className="facet-count">{item.count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

const isMoney = (value) => value === '' || (/^\d+(\.\d{1,2})?$/.test(value) && Number(value) <= 99999999);

// Brand + category lists with live counts, and a validated price range. Controlled via URL-backed `filters`.
export default function FilterSidebar({ facets, filters, activeCount, onChange, onClear }) {
  const [open, setOpen] = useState(false);
  const [minDraft, setMinDraft] = useState(filters.minPrice);
  const [maxDraft, setMaxDraft] = useState(filters.maxPrice);
  const [priceError, setPriceError] = useState('');

  // Keep the inputs in step when filters change elsewhere (e.g. "Clear all" or the back button).
  useEffect(() => {
    setMinDraft(filters.minPrice);
    setMaxDraft(filters.maxPrice);
    setPriceError('');
  }, [filters.minPrice, filters.maxPrice]);

  const applyPrice = (event) => {
    event.preventDefault();
    const min = minDraft.trim();
    const max = maxDraft.trim();
    if (!isMoney(min) || !isMoney(max)) return setPriceError('Enter amounts like 500 or 1299.50.');
    if (min && max && Number(min) > Number(max)) return setPriceError('Minimum cannot be higher than maximum.');
    setPriceError('');
    onChange({ minPrice: min, maxPrice: max });
    return undefined;
  };

  // Hide empty brands/categories, but never hide the one that is currently selected.
  const visible = (items, selected) => items.filter((item) => item.count > 0 || String(item.id) === selected);

  return (
    <aside className="filters-panel" aria-label="Product filters">
      <button
        type="button"
        className="filters-toggle"
        aria-expanded={open}
        aria-controls="filters-body"
        onClick={() => setOpen((current) => !current)}
      >
        Filters{activeCount > 0 && <span className="filters-count">{activeCount}</span>}
        <span className="filters-chevron" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>

      <div id="filters-body" className={open ? 'filters-body open' : 'filters-body'}>
        <div className="filters-head">
          <h2>Filters</h2>
          {activeCount > 0 && (
            <button type="button" className="link-button" onClick={onClear}>Clear all</button>
          )}
        </div>

        <FacetGroup title="Brand" items={visible(facets.brands, filters.brand)} selected={filters.brand} onSelect={(brand) => onChange({ brand })} />
        <FacetGroup title="Category" items={visible(facets.categories, filters.category)} selected={filters.category} onSelect={(category) => onChange({ category })} />

        <form className="facet" onSubmit={applyPrice} noValidate>
          <h3 className="facet-title">Price range</h3>
          <div className="price-inputs">
            <input
              inputMode="decimal"
              aria-label="Minimum price"
              placeholder="Min"
              value={minDraft}
              onChange={(e) => setMinDraft(e.target.value)}
            />
            <span aria-hidden="true">–</span>
            <input
              inputMode="decimal"
              aria-label="Maximum price"
              placeholder="Max"
              value={maxDraft}
              onChange={(e) => setMaxDraft(e.target.value)}
            />
          </div>
          {facets.price.max > 0 && (
            <p className="facet-hint">Catalogue range {formatPrice(facets.price.min)} – {formatPrice(facets.price.max)}</p>
          )}
          {priceError && <small className="field-error" role="alert">{priceError}</small>}
          <button className="btn btn-outline btn-block">Apply price</button>
        </form>
      </div>
    </aside>
  );
}
