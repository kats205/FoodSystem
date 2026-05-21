import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut, UtensilsCrossed } from 'lucide-react';
import { clearAuth, getStoredUser } from '../utils/auth';
import { useCart } from '../hooks/useCart';
import { NotificationBell } from '../components/common/NotificationBell';

export function UserLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const { cartCount } = useCart();

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--color-canvas)' }}>
      {/* Navbar */}
      <nav
        className="sticky top-0 z-50 flex items-center justify-between px-6 py-4"
        style={{ backgroundColor: 'var(--color-surface)', boxShadow: 'var(--shadow-nav)' }}
      >
        <Link to="/menu" className="flex items-center gap-2 font-bold text-xl" style={{ color: 'var(--color-primary)' }}>
          <UtensilsCrossed size={24} />
          <span>FriedChicken</span>
        </Link>

        <div className="flex items-center gap-4">
          <Link to="/menu" className="font-medium hover:opacity-70 transition-opacity" style={{ color: 'var(--color-text-primary)' }}>
            Menu
          </Link>
          {user && (
            <Link to="/orders" className="font-medium hover:opacity-70 transition-opacity" style={{ color: 'var(--color-text-primary)' }}>
              Đơn hàng
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <NotificationBell />
              {/* Cart with badge */}
              <Link to="/cart" className="relative p-2 rounded-full hover:bg-gray-100 transition-colors" id="navbar-cart-link">
                <ShoppingCart size={22} style={{ color: 'var(--color-text-primary)' }} />
                {cartCount > 0 && (
                  <span
                    className="absolute flex items-center justify-center text-white font-bold"
                    style={{
                      top: 2, right: 2,
                      minWidth: 18, height: 18,
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-primary)',
                      fontSize: '0.65rem',
                      lineHeight: 1,
                      padding: '0 4px',
                    }}
                  >
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </Link>
              <Link to="/profile" className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                <User size={22} style={{ color: 'var(--color-text-primary)' }} />
              </Link>
              <button onClick={handleLogout} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                <LogOut size={22} style={{ color: 'var(--color-text-secondary)' }} />
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-primary" style={{ padding: '8px 20px', fontSize: '0.875rem' }}>
              Đăng nhập
            </Link>
          )}
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer
        className="mt-auto py-6 px-6"
        style={{ backgroundColor: 'var(--color-brand-dark)', color: 'var(--color-text-on-dark)' }}
      >
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="flex items-center gap-2 font-bold text-lg mb-1">
            <UtensilsCrossed size={18} />
            <span>FriedChicken</span>
          </div>
          <p className="text-xs mb-2" style={{ color: 'var(--color-text-on-dark-soft)' }}>
            Gà rán giòn tan — Giao hàng tận nơi
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-on-dark-soft)', opacity: 0.8 }}>
            © {new Date().getFullYear()} FriedChicken. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
