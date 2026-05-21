import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard, ShoppingBag, Users, Tag, Truck,
  BarChart2, UtensilsCrossed, LogOut, ChevronRight, ChevronDown
} from 'lucide-react';
import { clearAuth } from '../utils/auth';

const NAV_ITEMS = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Đơn hàng' },
  { 
    icon: UtensilsCrossed, 
    label: 'Thực đơn',
    subItems: [
      { to: '/admin/categories', label: 'Danh mục' },
      { to: '/admin/products', label: 'Món ăn' },
      { to: '/admin/product-variants', label: 'Biến thể' },
      { to: '/admin/combos', label: 'Combo' },
    ]
  },
  { to: '/admin/vouchers', icon: Tag, label: 'Voucher' },
  { to: '/admin/delivery-zones', icon: Truck, label: 'Khu vực giao hàng' },
  { to: '/admin/users', icon: Users, label: 'Người dùng' },
  { to: '/admin/reports', icon: BarChart2, label: 'Báo cáo' },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openDropdowns, setOpenDropdowns] = useState<string[]>([]);

  useEffect(() => {
    // Auto open dropdown if child is active
    NAV_ITEMS.forEach(item => {
      if (item.subItems && item.subItems.some(sub => location.pathname.startsWith(sub.to))) {
        setOpenDropdowns(prev => prev.includes(item.label) ? prev : [...prev, item.label]);
      }
    });
  }, [location.pathname]);

  const toggleDropdown = (label: string) => {
    setOpenDropdowns(prev => prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]);
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--color-canvas)' }}>
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col" style={{ backgroundColor: 'var(--color-brand-dark)', color: 'white' }}>
        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-2 font-bold text-lg">
            <UtensilsCrossed size={22} />
            <span>FC Admin</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.map((item) => {
            if (item.subItems) {
              const isOpen = openDropdowns.includes(item.label);
              const isActiveGroup = item.subItems.some(sub => location.pathname.startsWith(sub.to));
              
              return (
                <div key={item.label}>
                  <button
                    onClick={() => toggleDropdown(item.label)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActiveGroup && !isOpen
                        ? 'bg-white/10 text-white'
                        : 'text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <item.icon size={18} />
                    <span>{item.label}</span>
                    {isOpen ? (
                      <ChevronDown size={14} className="ml-auto opacity-70" />
                    ) : (
                      <ChevronRight size={14} className="ml-auto opacity-50" />
                    )}
                  </button>
                  
                  {isOpen && (
                    <div className="mt-1 mb-1 space-y-1 pl-9 pr-2">
                      {item.subItems.map(sub => (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          className={({ isActive }) =>
                            `block px-3 py-2 rounded-md text-sm transition-all ${
                              isActive
                                ? 'bg-white/20 text-white font-semibold'
                                : 'text-white/60 hover:bg-white/10 hover:text-white'
                            }`
                          }
                        >
                          {sub.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.to!}
                to={item.to!}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/70 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-all"
          >
            <LogOut size={18} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
