export const LOW_STOCK_THRESHOLD = 5;

export const getStockStatus = (stock) => {
  if (stock <= 0) return { key: 'out', label: 'Out of stock' };
  if (stock <= LOW_STOCK_THRESHOLD) return { key: 'low', label: 'Low stock' };
  return { key: 'in', label: 'In stock' };
};
