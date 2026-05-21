import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function LoginPage() {
  const { login, loginLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    login({ email, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: 'var(--color-canvas)' }}>
      <div className="card w-full" style={{ maxWidth: '420px', padding: '2.5rem' }}>
        {/* Brand */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
            style={{ backgroundColor: 'var(--color-primary)', color: 'white' }}
          >
            <LogIn size={28} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Đăng nhập</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>Chào mừng quay lại!</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className="form-label">Email</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="form-label">Mật khẩu</label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full mt-2"
            disabled={loginLoading}
            style={{ opacity: loginLoading ? 0.7 : 1 }}
          >
            {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="text-center mt-6 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold" style={{ color: 'var(--color-primary)' }}>
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
