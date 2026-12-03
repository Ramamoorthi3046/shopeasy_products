import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../api/axios.js';
import { createBrand, getBrands } from '../../hooks/brandapihooks.jsx';
import { createCategory, getCategories } from '../../hooks/categoryapihooks.jsx';
import CartIcon from '../../components/CartIcon.jsx';
import Loader from '../../components/Loader.jsx';
import Logo from '../../components/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { initials } from '../../utils/format.js';
import BrandManager from './BrandManager.jsx';
import CategoryManager from './CategoryManager.jsx';
import { sortByName } from './LookupManager.jsx';
import ProductsTab from './ProductsTab.jsx';

const TABS = [
  { id: 'products', label: 'Products', hint: 'Add, edit and remove products' },
  { id: 'brands', label: 'Brands', hint: 'Manage the brands products belong to' },
  { id: 'categories', label: 'Categories', hint: 'Manage the categories products belong to' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [tab, setTab] = useState('products');
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Brands and categories are loaded once and shared by the form and both manager tabs.
  useEffect(() => {
    let ignore = false;
    const loadLookups = async () => {
      try {
        const [brandList, categoryList] = await Promise.all([getBrands(), getCategories()]);
        if (ignore) return;
        setBrands(brandList);
        setCategories(categoryList);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    loadLookups();
    return () => {
      ignore = true;
    };
  }, []);

  const addBrand = useCallback(async (name) => {
    const created = await createBrand(name);
    setBrands((current) => sortByName([...current, created]));
    return created;
  }, []);

  const addCategory = useCallback(async (name) => {
    const created = await createCategory(name);
    setCategories((current) => sortByName([...current, created]));
    return created;
  }, []);

  const signOut = () => {
    logout();
    navigate('/login');
  };

  const current = TABS.find((item) => item.id === tab);

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Logo suffix="Admin" />
        <nav className="admin-nav" role="tablist" aria-orientation="vertical" aria-label="Dashboard sections">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              className={tab === id ? 'admin-nav-item active' : 'admin-nav-item'}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="admin-side-links">
          <Link to="/cart" className="admin-cart-link">
            <CartIcon size={15} /> View cart
            {count > 0 && <span className="cart-count">{count}</span>}
          </Link>
          <Link to="/">← View storefront</Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-top">
          <div>
            <h1>Catalogue management</h1>
            <p className="muted">{current.hint}</p>
          </div>
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{initials(user?.name)}</span>
            <span className="user-meta">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </span>
            <button type="button" className="btn btn-outline btn-small" onClick={signOut}>Sign out</button>
          </div>
        </header>

        {error && <div className="alert" role="alert">{error}</div>}
        {loading ? (
          <Loader />
        ) : (
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'products' && (
              <ProductsTab brands={brands} categories={categories} onAddBrand={addBrand} onAddCategory={addCategory} />
            )}
            {tab === 'brands' && <BrandManager brands={brands} setBrands={setBrands} />}
            {tab === 'categories' && <CategoryManager categories={categories} setCategories={setCategories} />}
          </div>
        )}
      </div>
    </div>
  );
}
