import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import type { UpdateProfileRequest } from '../../types';

export default function ProfilePage() {
  const { user, updateProfile, updateProfileLoading } = useAuth();
  const [form, setForm] = useState<UpdateProfileRequest>({
    fullName: '',
    phone: '',
    defaultAddress: '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName ?? '',
        phone: user.phone ?? '',
        defaultAddress: user.defaultAddress ?? '',
      });
    }
  }, [user?.fullName, user?.phone, user?.defaultAddress]);

  const set = (field: keyof UpdateProfileRequest) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName?.trim()) { toast.error('Vui lòng nhập họ tên'); return; }
    updateProfile(form);
  };

  return (
    <div style={{ maxWidth: '540px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-primary-dark)' }}>Hồ sơ của tôi</h1>
      <p className="mb-8" style={{ color: 'var(--color-text-secondary)' }}>Quản lý thông tin cá nhân</p>

      <div className="card" style={{ padding: '2rem' }}>
        {/* Email (readonly) */}
        <div className="mb-4">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-input"
            value={user?.email ?? ''}
            disabled
            style={{ opacity: 0.6 }}
          />
          <p className="form-error" style={{ color: 'var(--color-text-secondary)' }}>Email không thể thay đổi</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="profile-fullname" className="form-label">Họ và tên *</label>
            <input
              id="profile-fullname"
              type="text"
              className="form-input"
              placeholder="Nguyễn Văn A"
              value={form.fullName ?? ''}
              onChange={set('fullName')}
              required
            />
          </div>
          <div>
            <label htmlFor="profile-phone" className="form-label">Số điện thoại</label>
            <input
              id="profile-phone"
              type="tel"
              className="form-input"
              placeholder="0901234567"
              value={form.phone ?? ''}
              onChange={set('phone')}
            />
          </div>
          <div>
            <label htmlFor="profile-address" className="form-label">Địa chỉ mặc định</label>
            <input
              id="profile-address"
              type="text"
              className="form-input"
              placeholder="123 Đường ABC, Quận 1"
              value={form.defaultAddress ?? ''}
              onChange={set('defaultAddress')}
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full mt-2"
            disabled={updateProfileLoading}
            style={{ opacity: updateProfileLoading ? 0.7 : 1 }}
          >
            {updateProfileLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </form>
      </div>
    </div>
  );
}
