import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';

interface Voucher {
  id: number;
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  startsAt: string;
  endsAt: string;
  usageLimit?: number;
  usageLimitPerUser?: number;
  status: string;
}

interface VForm {
  code: string; discountPercent: string; minOrderAmount: string;
  startsAt: string; endsAt: string; usageLimit: string; usageLimitPerUser: string; status: string;
}
const EMPTY: VForm = { code: '', discountPercent: '', minOrderAmount: '0', startsAt: '', endsAt: '', usageLimit: '', usageLimitPerUser: '1', status: 'ACTIVE' };

export default function AdminVouchersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [form, setForm] = useState<VForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data: vouchers = [], isLoading } = useQuery<Voucher[]>({
    queryKey: ['admin-vouchers'],
    queryFn: adminMenuApi.getVouchers as () => Promise<Voucher[]>,
  });

  const { page, setPage, totalPages, pageItems: currentVouchers, fillerRows, hasPagination } = useAdminPagination(vouchers);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (v: Voucher) => {
    setEditing(v);
    setForm({
      code: v.code, discountPercent: String(v.discountPercent), minOrderAmount: String(v.minOrderAmount),
      startsAt: v.startsAt?.slice(0, 16) ?? '', endsAt: v.endsAt?.slice(0, 16) ?? '',
      usageLimit: String(v.usageLimit ?? ''), usageLimitPerUser: String(v.usageLimitPerUser ?? '1'), status: v.status,
    });
    setOpen(true);
  };
  const set = (k: keyof VForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.code.trim() || !form.discountPercent || !form.startsAt || !form.endsAt) {
      toast.error('Vui lòng điền đầy đủ thông tin bắt buộc'); return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.toUpperCase().trim(),
        discountPercent: Number(form.discountPercent),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
        usageLimitPerUser: form.usageLimitPerUser ? Number(form.usageLimitPerUser) : undefined,
        status: form.status,
      };
      if (editing) { await adminMenuApi.updateVoucher(editing.id, payload); toast.success('Đã cập nhật voucher'); }
      else { await adminMenuApi.createVoucher(payload); toast.success('Đã tạo voucher'); }
      qc.invalidateQueries({ queryKey: ['admin-vouchers'] });
      setOpen(false);
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); } finally { setSaving(false); }
  };

  const handleDelete = async (voucher: Voucher) => {
    if (!window.confirm(`Xóa voucher "${voucher.code}"?`)) return;
    try {
      await adminMenuApi.deleteVoucher(voucher.id);
      toast.success('Đã xóa voucher');
      qc.invalidateQueries({ queryKey: ['admin-vouchers'] });
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý Voucher</h1>
        <div className="flex items-center gap-2">
          <RefreshButton queryKeys={[['admin-vouchers']]} />
          <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Tạo voucher</button>
        </div>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Mã</th><th>Giảm</th><th>Đơn tối thiểu</th><th>Hiệu lực</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {(currentVouchers as Voucher[]).map((v) => (
                <tr key={v.id}>
                  <td><span className="font-bold" style={{ fontFamily: 'monospace', color: 'var(--color-primary)' }}>{v.code}</span></td>
                  <td>{v.discountPercent}%</td>
                  <td>{v.minOrderAmount?.toLocaleString('vi-VN')}đ</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                    {new Date(v.startsAt).toLocaleDateString('vi-VN')} → {new Date(v.endsAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td><span className={`badge ${v.status === 'ACTIVE' ? 'badge-completed' : 'badge-cancelled'}`}>{v.status === 'ACTIVE' ? 'Hoạt động' : 'Hết hạn'}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(v)} title="Sửa"><Pencil size={15} /></button>
                      <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => handleDelete(v)} title="Xóa"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              <TableFillerRows count={fillerRows} colSpan={6} />
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && hasPagination && (
        <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa voucher' : 'Tạo voucher'}>
        <div className="flex flex-col gap-3" style={{ maxHeight: '72vh', overflowY: 'auto', overflowX: 'hidden', paddingRight: 2 }}>
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1" style={{ minWidth: 260 }}>
              <label className="form-label">Mã voucher *</label>
              <input className="form-input" value={form.code} onChange={set('code')} placeholder="SUMMER20" style={{ textTransform: 'uppercase' }} />
            </div>
            <div style={{ width: 110 }}>
              <label className="form-label">Giảm (%) *</label>
              <input className="form-input" type="number" min="1" max="100" value={form.discountPercent} onChange={set('discountPercent')} placeholder="20" />
            </div>
          </div>
          <div>
            <label className="form-label">Đơn tối thiểu (VNĐ)</label>
            <input className="form-input" type="number" min="0" value={form.minOrderAmount} onChange={set('minOrderAmount')} />
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1" style={{ minWidth: 220 }}>
              <label className="form-label">Bắt đầu *</label>
              <input className="form-input" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} />
            </div>
            <div className="flex-1" style={{ minWidth: 220 }}>
              <label className="form-label">Kết thúc *</label>
              <input className="form-input" type="datetime-local" value={form.endsAt} onChange={set('endsAt')} />
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1" style={{ minWidth: 180 }}>
              <label className="form-label">Tổng lượt dùng</label>
              <input className="form-input" type="number" min="0" value={form.usageLimit} onChange={set('usageLimit')} placeholder="Không giới hạn" />
            </div>
            <div className="flex-1" style={{ minWidth: 180 }}>
              <label className="form-label">Lượt/người</label>
              <input className="form-input" type="number" min="1" value={form.usageLimitPerUser} onChange={set('usageLimitPerUser')} />
            </div>
          </div>
          <div>
            <label className="form-label">Trạng thái</label>
            <select className="form-input" value={form.status} onChange={set('status')}>
              <option value="ACTIVE">Hoạt động</option>
              <option value="INACTIVE">Vô hiệu hoá</option>
            </select>
          </div>
          <div className="flex gap-3 justify-end mt-2">
            <button className="btn-secondary" onClick={() => setOpen(false)}>Huỷ</button>
            <button className="btn-primary" disabled={saving} onClick={handleSave}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
