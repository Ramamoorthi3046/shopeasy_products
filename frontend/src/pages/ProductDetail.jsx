import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import { getProduct } from '../hooks/productapihooks.jsx';
import CartIcon from '../components/CartIcon.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Loader from '../components/Loader.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { useCart } from '../context/CartContext.jsx';
import StockBadge from '../components/StockBadge.jsx';
import { formatDate, formatPrice } from '../utils/format.js';
import { getImageUrl, handleImageError } from '../utils/getImageUrl.js';

export default function ProductDetail() {
  const { id } = useParams();
  const location = useLocation();
  // The storefront passes its query string along, so the way back restores the same filters and sort.
  const backTo = `/${location.state?.from ?? ''}`;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const { addItem, quantityOf } = useCart();

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setProduct(null);
      setQuantity(1);
      try {
        const result = await getProduct(id);
        if (!ignore) setProduct(result);
      } catch (err) {
        if (!ignore) setError({ notFound: err.response?.status === 404 || err.response?.status === 400, message: getErrorMessage(err) });
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();

    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <Loader label="Loading product…" />;

  const inCart = product ? quantityOf(product.id) : 0;
  const available = product ? Math.max(product.stock - inCart, 0) : 0;
  const handleAdd = () => {
    if (addItem(product, Math.min(quantity, available))) setQuantity(1);
  };

  if (error) {
    return (
      <EmptyState title={error.notFound ? 'Product not found' : 'Something went wrong'}>
        {error.notFound ? 'This product does not exist or is no longer available.' : error.message}{' '}
        <Link to="/">Back to the store</Link>
      </EmptyState>
    );
  }

  return (
    <article className="detail">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to={backTo}>← Back to results</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/?category=${product.category_id}`}>{product.category?.name}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <div className="detail-layout">
        <div className="detail-media">
          <img className="detail-image" src={getImageUrl(product.image)} alt={product.name} onError={handleImageError} />
        </div>

        <div className="detail-info">
          <span className="eyebrow">{product.brand?.name}</span>
          <h1>{product.name}</h1>
          <div className="detail-pricing">
            <p className="detail-price">{formatPrice(product.price)}</p>
            <StockBadge stock={product.stock} showCount />
          </div>

          <dl className="detail-meta">
            <div><dt>SKU</dt><dd><code>{product.sku}</code></dd></div>
            <div><dt>Added</dt><dd>{formatDate(product.createdAt)}</dd></div>
            <div><dt>Category</dt><dd>{product.category?.name}</dd></div>
          </dl>

          <p className="detail-description">{product.description}</p>

          <div className="detail-actions">
            {available > 0 ? (
              <>
                <QuantityStepper value={Math.min(quantity, available)} max={available} onChange={setQuantity} />
                <button type="button" className="btn" onClick={handleAdd}>
                  <CartIcon size={16} /> Add to cart
                </button>
              </>
            ) : (
              <button type="button" className="btn" disabled>
                {product.stock <= 0 ? 'Out of stock' : 'All available units are in your cart'}
              </button>
            )}
            <Link to={backTo} className="btn btn-outline">Keep browsing</Link>
          </div>
          {inCart > 0 && (
            <p className="muted in-cart-note">
              {inCart} in your cart · <Link to="/cart">View cart</Link>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
