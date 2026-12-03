import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Loader from './components/Loader.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Signup from './pages/Signup.jsx';
import Storefront from './pages/Storefront.jsx';

// The admin bundle is only downloaded when an admin opens the dashboard.
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));

export default function App() {
  const { pathname } = useLocation();
  const { isAdmin, loading } = useAuth();
  // The dashboard brings its own sidebar and header, so the storefront navbar steps aside for admins.
  const adminShell = pathname.startsWith('/admin') && (isAdmin || loading);

  return (
    <>
      {!adminShell && <Navbar />}
      <main className={adminShell ? undefined : 'container'}>
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/" element={<Storefront />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute adminOnly>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}
