import { Link } from 'react-router-dom';

// Small gold monogram + wordmark. `suffix` adds a quiet label, e.g. "Admin".
export default function Logo({ suffix }) {
  return (
    <Link to="/" className="brand" aria-label="ShopEasy home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 3l8 9-8 9-8-9 8-9Z" />
        </svg>
      </span>
      <span className="brand-name">ShopEasy{suffix && <span className="brand-suffix"> {suffix}</span>}</span>
    </Link>
  );
}
