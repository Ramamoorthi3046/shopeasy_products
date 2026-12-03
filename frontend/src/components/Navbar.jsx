import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import CartIcon from './CartIcon.jsx';
import Logo from './Logo.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Logo />
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end>Shop</NavLink>
          {isAdmin && <NavLink to="/admin">Dashboard</NavLink>}
          <NavLink to="/cart" className="nav-cart" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
            <CartIcon size={17} />
            <span className="nav-cart-text">Cart</span>
            {count > 0 && <span className="cart-count">{count}</span>}
          </NavLink>
          {user ? (
            <>
              <span className="nav-user">Hi, {user.name}</span>
              <button type="button" className="btn btn-outline btn-small" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <Link to="/signup" className="btn btn-small">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
