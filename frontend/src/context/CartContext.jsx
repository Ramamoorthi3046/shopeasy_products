import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { formatPrice } from '../utils/format.js';
import { useToast } from './ToastContext.jsx';

const STORAGE_KEY = 'shopeasy_cart';
const CartContext = createContext(null);

// Only what the cart needs to render is stored. Price and stock are re-checked against the API on the cart page.
const toSnapshot = (product) => ({
  id: product.id,
  name: product.name,
  sku: product.sku,
  brand: product.brand?.name ?? '',
  image: product.image ?? null,
  price: Number(product.price),
  stock: Number(product.stock)
});

const readStorage = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line) => line?.product?.id && Number.isFinite(line.product.price) && Number.isInteger(line.quantity) && line.quantity > 0
    );
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const toast = useToast();
  const [lines, setLines] = useState(readStorage);
  // `sync` is called from effects, so it reads the latest lines from a ref and keeps a stable identity.
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  // Keep several open tabs in step.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) setLines(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const quantityOf = useCallback((id) => lines.find((line) => line.product.id === id)?.quantity ?? 0, [lines]);

  const addItem = useCallback(
    (product, quantity = 1) => {
      const stock = Number(product.stock);
      const inCart = lines.find((line) => line.product.id === product.id)?.quantity ?? 0;

      if (stock <= 0) {
        toast.error(`${product.name} is out of stock.`);
        return false;
      }
      if (inCart >= stock) {
        toast.error(`You already have all ${stock} available in your cart.`);
        return false;
      }

      const next = Math.min(inCart + quantity, stock);
      setLines((current) => {
        const exists = current.some((line) => line.product.id === product.id);
        if (exists) {
          return current.map((line) => (line.product.id === product.id ? { product: toSnapshot(product), quantity: next } : line));
        }
        return [...current, { product: toSnapshot(product), quantity: next }];
      });
      toast.success(next < inCart + quantity ? `Added the last ${stock} in stock.` : `${product.name} added to your cart.`);
      return true;
    },
    [lines, toast]
  );

  const setQuantity = useCallback((id, quantity) => {
    setLines((current) =>
      current
        .map((line) => (line.product.id === id ? { ...line, quantity: Math.min(quantity, line.product.stock) } : line))
        .filter((line) => line.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((id) => setLines((current) => current.filter((line) => line.product.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);

  // `fresh` maps product id -> latest product from the API, or null when it no longer exists.
  // Returns messages about anything that changed so the cart page can tell the shopper.
  const sync = useCallback(
    (fresh) => {
      const current = linesRef.current;
      const notes = [];
      const next = [];
      current.forEach((line) => {
        if (!(line.product.id in fresh)) {
          next.push(line);
          return;
        }
        const latest = fresh[line.product.id];
        if (!latest || Number(latest.stock) <= 0) {
          notes.push(`${line.product.name} is no longer available and was removed.`);
          return;
        }
        const snapshot = toSnapshot(latest);
        let quantity = line.quantity;
        if (quantity > snapshot.stock) {
          quantity = snapshot.stock;
          notes.push(`${snapshot.name}: only ${snapshot.stock} left, quantity reduced.`);
        }
        if (snapshot.price !== line.product.price) {
          notes.push(`${snapshot.name}: price changed from ${formatPrice(line.product.price)} to ${formatPrice(snapshot.price)}.`);
        }
        next.push({ product: snapshot, quantity });
      });
      if (JSON.stringify(next) !== JSON.stringify(current)) setLines(next);
      return notes;
    },
    []
  );

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce((total, line) => total + line.quantity * line.product.price, 0),
      quantityOf,
      addItem,
      setQuantity,
      removeItem,
      clear,
      sync
    }),
    [lines, quantityOf, addItem, setQuantity, removeItem, clear, sync]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
