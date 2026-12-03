import { useCart } from '../context/CartContext.jsx';
import CartIcon from './CartIcon.jsx';

// Used on the product card; the detail page has its own quantity-aware button.
export default function AddToCartButton({ product, className = '' }) {
  const { addItem, quantityOf } = useCart();
  const soldOut = Number(product.stock) <= 0;
  const maxed = !soldOut && quantityOf(product.id) >= Number(product.stock);

  let label = 'Add to cart';
  if (soldOut) label = 'Sold out';
  else if (maxed) label = 'In cart';

  return (
    <button
      type="button"
      className={`btn btn-small add-to-cart ${className}`.trim()}
      disabled={soldOut || maxed}
      aria-label={`${label}: ${product.name}`}
      onClick={() => addItem(product)}
    >
      <CartIcon size={15} />
      <span className="add-label">{label}</span>
    </button>
  );
}
