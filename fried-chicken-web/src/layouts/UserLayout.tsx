import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, LogOut, UtensilsCrossed } from 'lucide-react';
import { clearAuth, getStoredUser } from '../../utils/auth';

export function UserLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--color-canvas)' }}>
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
          <Link to="/orders" className="font-medium hover:opacity-70 transition-opacity" style={{ color: 'var(--color-text-primary)' }}>
            Đơn hàng
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to="/cart" className="relative p-2 rounded-full hover:bg-gray-100 transition-colors">
                <ShoppingCart size={22} style={{ color: 'var(--color-text-primary)' }} />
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
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
