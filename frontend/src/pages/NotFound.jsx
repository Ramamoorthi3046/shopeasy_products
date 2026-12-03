import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return (
    <EmptyState title="Page not found">
      The page you are looking for does not exist. <Link to="/">Back to the store</Link>
    </EmptyState>
  );
}
