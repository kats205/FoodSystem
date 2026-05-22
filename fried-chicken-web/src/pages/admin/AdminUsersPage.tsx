import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { adminUsersApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';

type UserForm = {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  defaultAddress: string;
  role: 'USER' | 'ADMIN';
};

const EMPTY_FORM: UserForm = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  defaultAddress: '',
  role: 'USER',
};

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);

  const { data: users = [], isLoading } = useQuery({ queryKey: ['admin-users'], queryFn: adminUsersApi.getAll });

  const { page, setPage, totalPages, pageItems: currentUsers, fillerRows, hasPagination } = useAdminPagination(users);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const setField = (key: keyof UserForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const handleCreate = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      toast.error('Vui lòng nhập họ tên, email và mật khẩu');
      return;
    }

    if (form.password.length < 6) {
      toast.error('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setSaving(true);
    try {
      await adminUsersApi.create({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        defaultAddress: form.defaultAddress.trim() || undefined,
        role: form.role,
      });
      toast.success('Đã tạo người dùng');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: string } }).response?.data;
      toast.error(typeof msg === 'string' ? msg : 'Tạo người dùng thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number, locked: boolean) => {
    try {
      if (locked) { await adminUsersApi.unlock(id); toast.success('Đã mở khoá tài khoản'); }
      else { await adminUsersApi.lock(id); toast.success('Đã khoá tài khoản'); }
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch { toast.error('Thao tác thất bại'); }
  };

  const handleDelete = async (user: { id: number; fullName: string; role: string }) => {
    if (!window.confirm(`Xóa người dùng "${user.fullName}"?`)) return;
    try {
      await adminUsersApi.delete(user.id);
      toast.success('Đã xóa người dùng');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch { toast.error('Xóa người dùng thất bại'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý người dùng</h1>
        <div className="flex items-center gap-2">
          <RefreshButton queryKeys={[['admin-users']]} />
          <button className="btn-primary flex items-center gap-2" onClick={openAdd}>
            <Plus size={16} /> Thêm người dùng
          </button>
        </div>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead>
              <tr><th>Họ tên</th><th>Email</th><th>SĐT</th><th>Vai trò</th><th>Trạng thái</th><th>Ngày tạo</th><th></th></tr>
            </thead>
            <tbody>
              {currentUsers.map((u) => {
                const locked = u.status === 'LOCKED';
                return (
                  <tr key={u.id}>
                    <td className="font-semibold">{u.fullName}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{u.email}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{u.phone ?? '-'}</td>
                    <td>
                      <span className={`badge ${u.role === 'ADMIN' ? 'badge-confirmed' : 'badge-pending'}`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`badge ${u.status === 'ACTIVE' ? 'badge-completed' : 'badge-cancelled'}`}>{u.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khoá'}</span>
                    </td>
                    <td style={{ color: 'var(--color-text-secondary)', fontSize: '0.8rem' }}>
                      {new Date(u.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td>
                      <div className="flex gap-2">
                        {u.role !== 'ADMIN' && (
                          <button
                            className="btn-icon"
                            title={locked ? 'Mở khoá' : 'Khoá tài khoản'}
                            style={{ border: 'none', color: locked ? 'var(--color-success)' : 'var(--color-error)' }}
                            onClick={() => handleToggle(u.id, locked)}
                          >
                            {locked ? <Unlock size={16} /> : <Lock size={16} />}
                          </button>
                        )}
                        <button
                          className="btn-icon"
                          title="Xóa"
                          style={{ border: 'none', color: 'var(--color-error)' }}
                          onClick={() => handleDelete(u)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              <TableFillerRows count={fillerRows} colSpan={7} />
            </tbody>
          </table>
        </div>
      )}
      {!isLoading && hasPagination && (
        <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Thêm người dùng">
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Họ tên *</label>
            <input className="form-input" value={form.fullName} onChange={setField('fullName')} placeholder="Nguyễn Văn A" />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="form-label">Email *</label>
              <input className="form-input" type="email" value={form.email} onChange={setField('email')} placeholder="user@example.com" />
            </div>
            <div className="flex-1">
              <label className="form-label">Mật khẩu *</label>
              <input className="form-input" type="password" value={form.password} onChange={setField('password')} placeholder="Tối thiểu 6 ký tự" />
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="form-label">Số điện thoại</label>
              <input className="form-input" value={form.phone} onChange={setField('phone')} placeholder="090..." />
            </div>
            <div className="flex-1">
              <label className="form-label">Vai trò</label>
              <select className="form-input" value={form.role} onChange={setField('role')}>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Địa chỉ mặc định</label>
            <input className="form-input" value={form.defaultAddress} onChange={setField('defaultAddress')} placeholder="Địa chỉ giao hàng..." />
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn-secondary" onClick={() => setOpen(false)}>Huỷ</button>
            <button className="btn-primary" disabled={saving} onClick={handleCreate}>{saving ? 'Đang lưu...' : 'Tạo người dùng'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
