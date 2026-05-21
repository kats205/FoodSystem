import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export default function RegisterPage() {
  const { register, registerLoading } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    defaultAddress: '',
  });

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.password) return;
    register({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      phone: form.phone || undefined,
      defaultAddress: form.defaultAddress || undefined,
    });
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
            <UserPlus size={28} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Đăng ký</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>Tạo tài khoản để đặt hàng</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="reg-name" className="form-label">Họ và tên *</label>
            <input id="reg-name" type="text" className="form-input" placeholder="Nguyễn Văn A"
              value={form.fullName} onChange={set('fullName')} required />
          </div>

          <div>
            <label htmlFor="reg-email" className="form-label">Email *</label>
            <input id="reg-email" type="email" className="form-input" placeholder="you@example.com"
              value={form.email} onChange={set('email')} required autoComplete="email" />
          </div>

          <div>
            <label htmlFor="reg-password" className="form-label">Mật khẩu * (tối thiểu 6 ký tự)</label>
            <input id="reg-password" type="password" className="form-input" placeholder="••••••••"
              value={form.password} onChange={set('password')} required minLength={6} autoComplete="new-password" />
          </div>

          <div>
            <label htmlFor="reg-phone" className="form-label">Số điện thoại</label>
            <input id="reg-phone" type="tel" className="form-input" placeholder="0901234567"
              value={form.phone} onChange={set('phone')} />
          </div>

          <div>
            <label htmlFor="reg-address" className="form-label">Địa chỉ mặc định</label>
            <input id="reg-address" type="text" className="form-input" placeholder="123 Đường ABC, Quận 1"
              value={form.defaultAddress} onChange={set('defaultAddress')} />
          </div>

          <button
            type="submit"
            className="btn-primary w-full mt-2"
            disabled={registerLoading}
            style={{ opacity: registerLoading ? 0.7 : 1 }}
          >
            {registerLoading ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center mt-6 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold" style={{ color: 'var(--color-primary)' }}>
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
