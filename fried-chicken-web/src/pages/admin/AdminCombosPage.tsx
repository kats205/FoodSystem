import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import type { Combo } from '../../types';

interface ComboItemForm { productId: string; quantity: string; }
interface ComboForm { name: string; description: string; price: string; imageUrl: string; items: ComboItemForm[]; }
const EMPTY: ComboForm = { name: '', description: '', price: '', imageUrl: '', items: [{ productId: '', quantity: '1' }] };

export default function AdminCombosPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Combo | null>(null);
  const [form, setForm] = useState<ComboForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: combos = [], isLoading } = useQuery({ queryKey: ['admin-combos'], queryFn: adminMenuApi.getCombos });
  const { data: products = [] } = useQuery({ queryKey: ['admin-products'], queryFn: adminMenuApi.getProducts });

  const totalPages = Math.ceil(combos.length / itemsPerPage);
  const currentCombos = combos.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (c: Combo) => {
    setEditing(c);
    setForm({
      name: c.name, description: c.description ?? '', price: String(c.price), imageUrl: c.imageUrl ?? '',
      items: c.items?.map((i) => ({ productId: String(i.productId ?? ''), quantity: String(i.quantity) })) ?? [{ productId: '', quantity: '1' }],
    });
    setOpen(true);
  };
  const set = (k: keyof ComboForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const setItem = (idx: number, k: keyof ComboItemForm, val: string) =>
    setForm((p) => { const items = [...p.items]; items[idx] = { ...items[idx], [k]: val }; return { ...p, items }; });
  const addItem = () => setForm((p) => ({ ...p, items: [...p.items, { productId: '', quantity: '1' }] }));
  const removeItem = (idx: number) => setForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.price) { toast.error('Vui lòng nhập tên và giá'); return; }
    const price = Number(form.price);
    if (isNaN(price) || price <= 0) { toast.error('Giá không hợp lệ'); return; }
    const items = form.items.filter((i) => i.productId).map((i) => ({ productId: Number(i.productId), quantity: Number(i.quantity) || 1 }));
    if (items.length === 0) { toast.error('Thêm ít nhất 1 món vào combo'); return; }

    setSaving(true);
    try {
      const payload = { name: form.name, description: form.description || undefined, price, imageUrl: form.imageUrl || undefined, items };
      if (editing) { await adminMenuApi.updateCombo(editing.id, payload); toast.success('Đã cập nhật combo'); }
      else { await adminMenuApi.createCombo(payload); toast.success('Đã tạo combo'); }
      qc.invalidateQueries({ queryKey: ['admin-combos'] });
      setOpen(false);
    } catch { toast.error('Lưu thất bại'); } finally { setSaving(false); }
  };

  return (
    <div>
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 mb-4 text-sm font-medium transition-colors hover:opacity-70"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        <ArrowLeft size={16} />
        Trở lại
      </button>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý Combo</h1>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm combo</button>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Tên combo</th><th>Giá</th><th>Số món</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {currentCombos.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {c.imageUrl ? <img src={c.imageUrl} alt={c.name} style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} /> :
                        <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: 'var(--color-canvas-warm)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📦</div>}
                      <span className="font-semibold">{c.name}</span>
                    </div>
                  </td>
                  <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{c.price.toLocaleString('vi-VN')}đ</td>
                  <td>{c.items?.length ?? 0} món</td>
                  <td><span className={`badge ${c.isAvailable ? 'badge-completed' : 'badge-cancelled'}`}>{c.isAvailable ? 'Đang bán' : 'Tạm ẩn'}</span></td>
                  <td><button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(c)}><Pencil size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa combo' : 'Thêm combo'}>
        <div className="flex flex-col gap-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          <div>
            <label className="form-label">Tên combo *</label>
            <input className="form-input" value={form.name} onChange={set('name')} placeholder="VD: Combo 2 Người" />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="form-label">Giá (VNĐ) *</label>
              <input className="form-input" type="number" value={form.price} onChange={set('price')} placeholder="89000" />
            </div>
            <div className="flex-1">
              <label className="form-label">URL Hình ảnh</label>
              <input className="form-input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className="form-label">Mô tả</label>
            <input className="form-input" value={form.description} onChange={set('description')} placeholder="Mô tả ngắn..." />
          </div>

          {/* Combo items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="form-label" style={{ margin: 0 }}>Món trong combo *</label>
              <button className="btn-secondary btn-sm flex items-center gap-1" onClick={addItem}><Plus size={12} /> Thêm món</button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2 items-center">
                <select className="form-input flex-1" value={item.productId}
                  onChange={(e) => setItem(idx, 'productId', e.target.value)}>
                  <option value="">Chọn món...</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input className="form-input" style={{ width: 70 }} type="number" min="1" value={item.quantity}
                  onChange={(e) => setItem(idx, 'quantity', e.target.value)} placeholder="SL" />
                {form.items.length > 1 && (
                  <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => removeItem(idx)}><Trash2 size={15} /></button>
                )}
              </div>
            ))}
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
