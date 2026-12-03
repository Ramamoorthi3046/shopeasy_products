import { memo } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl, handleImageError } from '../utils/getImageUrl.js';
import { formatPrice } from '../utils/format.js';
import AddToCartButton from './AddToCartButton.jsx';
import StockBadge from './StockBadge.jsx';

// `from` is the storefront query string, handed to the detail page so "Back to results" restores the filters.
// The link covers the image and title only: a button must not live inside an <a>.
function ProductCard({ product, from = '' }) {
  return (
    <article className="card">
      <Link
        to={`/product/${product.id}`}
        state={{ from }}
        className="card-link"
        aria-label={`${product.name}, ${formatPrice(product.price)}`}
      >
        <div className="card-media">
          <img
            src={getImageUrl(product.image)}
            alt={product.name}
            width="400"
            height="300"
            loading="lazy"
            onError={handleImageError}
          />
          <StockBadge stock={product.stock} className="card-badge" />
        </div>
        <div className="card-body">
          <span className="tag">{product.brand?.name}</span>
          <h3>{product.name}</h3>
        </div>
      </Link>
      <div className="card-footer">
        <strong className="price">{formatPrice(product.price)}</strong>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}

export default memo(ProductCard);
