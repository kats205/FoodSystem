import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import type { DeliveryZone } from '../../types';

interface ZoneForm { name: string; shippingFee: string; isActive: boolean; }
const EMPTY: ZoneForm = { name: '', shippingFee: '', isActive: true };

export default function AdminDeliveryZonesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryZone | null>(null);
  const [form, setForm] = useState<ZoneForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: zones = [], isLoading } = useQuery({ queryKey: ['admin-zones'], queryFn: adminMenuApi.getDeliveryZones });

  const totalPages = Math.ceil(zones.length / itemsPerPage);
  const currentZones = zones.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (z: DeliveryZone) => { setEditing(z); setForm({ name: z.name, shippingFee: String(z.shippingFee), isActive: z.isActive }); setOpen(true); };
  const set = (k: keyof ZoneForm) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Vui lòng nhập tên khu vực'); return; }
    const fee = Number(form.shippingFee);
    if (isNaN(fee) || fee < 0) { toast.error('Phí ship không hợp lệ'); return; }
    setSaving(true);
    try {
      const payload = { name: form.name, shippingFee: fee, isActive: form.isActive };
      if (editing) { await adminMenuApi.updateDeliveryZone(editing.id, payload); toast.success('Đã cập nhật'); }
      else { await adminMenuApi.createDeliveryZone(payload); toast.success('Đã tạo khu vực'); }
      qc.invalidateQueries({ queryKey: ['admin-zones'] });
      setOpen(false);
    } catch { toast.error('Lưu thất bại'); } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Khu vực giao hàng</h1>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm khu vực</button>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Tên khu vực</th><th>Phí giao hàng</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {currentZones.map((z) => (
                <tr key={z.id}>
                  <td className="font-semibold">{z.name}</td>
                  <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{z.shippingFee.toLocaleString('vi-VN')}đ</td>
                  <td><span className={`badge ${z.isActive ? 'badge-completed' : 'badge-cancelled'}`}>{z.isActive ? 'Hoạt động' : 'Tắt'}</span></td>
                  <td><button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(z)}><Pencil size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa khu vực' : 'Thêm khu vực'}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Tên khu vực *</label>
            <input className="form-input" value={form.name} onChange={set('name')} placeholder="VD: Quận 1" />
          </div>
          <div>
            <label className="form-label">Phí giao hàng (VNĐ)</label>
            <input className="form-input" type="number" min="0" value={form.shippingFee} onChange={set('shippingFee')} placeholder="15000" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="zone-active" checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} />
            <label htmlFor="zone-active" className="form-label" style={{ margin: 0 }}>Hoạt động</label>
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
