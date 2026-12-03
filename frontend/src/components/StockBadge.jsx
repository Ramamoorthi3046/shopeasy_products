import { getStockStatus } from '../utils/stockStatus.js';

export default function StockBadge({ stock, showCount = false, className = '' }) {
  const { key, label } = getStockStatus(stock);
  return (
    <span className={`badge badge-${key} ${className}`.trim()}>
      {label}
      {showCount && key !== 'out' ? ` (${stock})` : ''}
    </span>
  );
}
