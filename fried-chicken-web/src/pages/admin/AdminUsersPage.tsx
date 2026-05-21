import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { adminUsersApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: users = [], isLoading } = useQuery({ queryKey: ['admin-users'], queryFn: adminUsersApi.getAll });

  const totalPages = Math.ceil(users.length / itemsPerPage);
  const currentUsers = users.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handleToggle = async (id: number, locked: boolean) => {
    try {
      if (locked) { await adminUsersApi.unlock(id); toast.success('Đã mở khoá tài khoản'); }
      else { await adminUsersApi.lock(id); toast.success('Đã khoá tài khoản'); }
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch { toast.error('Thao tác thất bại'); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-primary-dark)' }}>Quản lý người dùng</h1>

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
                    <td style={{ color: 'var(--color-text-secondary)' }}>{u.phone ?? '—'}</td>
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!isLoading && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}
