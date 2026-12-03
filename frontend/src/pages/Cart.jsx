import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProduct } from '../hooks/productapihooks.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/format.js';
import { getImageUrl, handleImageError } from '../utils/getImageUrl.js';

export default function Cart() {
  const { lines, count, subtotal, setQuantity, removeItem, clear, sync } = useCart();
  const [notes, setNotes] = useState([]);
  const [confirmClear, setConfirmClear] = useState(false);
  // Only the items present when the page opens are re-checked.
  const [initialIds] = useState(() => lines.map((line) => line.product.id));

  // The cart is stored in the browser, so prices and stock may have changed since the items were added.
  useEffect(() => {
    let ignore = false;

    const refresh = async () => {
      const fresh = {};
      await Promise.all(
        initialIds.map(async (id) => {
          try {
            fresh[id] = await getProduct(id);
          } catch (err) {
            // Only a definite "gone" removes an item. A network error leaves the cart untouched.
            if (err.response?.status === 404 || err.response?.status === 400) fresh[id] = null;
          }
        })
      );
      if (!ignore) setNotes(sync(fresh));
    };

    if (initialIds.length) refresh();

    return () => {
      ignore = true;
    };
  }, [initialIds, sync]);

  if (lines.length === 0) {
    return (
      <>
        <EmptyState title="Your cart is empty">
          Browse the collection and add something you like. <Link to="/">Start shopping</Link>
        </EmptyState>
        {notes.length > 0 && <CartNotes notes={notes} />}
      </>
    );
  }

  return (
    <section className="cart">
      <header className="shop-head">
        <span className="eyebrow">Your selection</span>
        <h1>Shopping cart</h1>
        <p className="muted">{count} item{count === 1 ? '' : 's'}</p>
      </header>

      {notes.length > 0 && <CartNotes notes={notes} />}

      <div className="cart-layout">
        <ul className="cart-list">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="cart-line">
              <Link to={`/product/${product.id}`} className="cart-thumb">
                <img src={getImageUrl(product.image)} alt="" width="96" height="72" onError={handleImageError} />
              </Link>

              <div className="cart-info">
                <span className="tag">{product.brand}</span>
                <Link to={`/product/${product.id}`} className="cart-name">{product.name}</Link>
                <span className="muted cart-unit">{formatPrice(product.price)} each · {product.stock} in stock</span>
              </div>

              <QuantityStepper
                value={quantity}
                max={product.stock}
                label={`Quantity of ${product.name}`}
                onChange={(next) => setQuantity(product.id, next)}
              />

              <strong className="price cart-total">{formatPrice(product.price * quantity)}</strong>

              <button
                type="button"
                className="link-button cart-remove"
                aria-label={`Remove ${product.name} from cart`}
                onClick={() => removeItem(product.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>

        <aside className="cart-summary" aria-label="Order summary">
          <h2>Summary</h2>
          <dl>
            <div><dt>Items</dt><dd>{count}</dd></div>
            <div className="cart-summary-total"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
          </dl>
          <Link to="/" className="btn btn-outline btn-block">Continue shopping</Link>
          <button type="button" className="btn btn-danger btn-block" onClick={() => setConfirmClear(true)}>Clear cart</button>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message={`All ${count} item${count === 1 ? '' : 's'} will be removed from your cart.`}
        confirmLabel="Clear cart"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clear();
          setConfirmClear(false);
        }}
      />
    </section>
  );
}

function CartNotes({ notes }) {
  return (
    <div className="alert alert-info" role="status">
      <strong>Your cart was updated</strong>
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </div>
  );
}
