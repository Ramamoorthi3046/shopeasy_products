import { memo } from 'react';
import StockBadge from '../../components/StockBadge.jsx';
import { formatPrice } from '../../utils/format.js';
import { getImageUrl, handleImageError } from '../../utils/getImageUrl.js';

const Row = memo(function Row({ product, editing, onEdit, onDelete }) {
  return (
    <tr className={editing ? 'row-editing' : undefined}>
      <td>
        <img className="thumb" src={getImageUrl(product.image)} alt={product.name} width="56" height="56" loading="lazy" onError={handleImageError} />
      </td>
      <td className="cell-name">{product.name}</td>
      <td><code>{product.sku}</code></td>
      <td>{product.brand?.name}</td>
      <td>{product.category?.name}</td>
      <td className="num">{formatPrice(product.price)}</td>
      <td><StockBadge stock={product.stock} showCount /></td>
      <td>
        <span className={`badge ${product.is_active ? 'badge-in' : 'badge-muted'}`}>
          {product.is_active ? 'Active' : 'Hidden'}
        </span>
      </td>
      <td className="actions">
        <button type="button" className="btn btn-small btn-outline" onClick={() => onEdit(product)} aria-label={`Edit ${product.name}`}>Edit</button>
        <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(product)} aria-label={`Delete ${product.name}`}>Delete</button>
      </td>
    </tr>
  );
});

export default function ProductTable({ items, editingId, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Image</span></th>
            <th scope="col">Title</th>
            <th scope="col">SKU</th>
            <th scope="col">Brand</th>
            <th scope="col">Category</th>
            <th scope="col" className="num">Price</th>
            <th scope="col">Inventory</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((product) => (
            <Row key={product.id} product={product} editing={product.id === editingId} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
