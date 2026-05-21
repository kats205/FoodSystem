import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import type { ProductVariant } from '../../types';

interface VarForm { productId: string; size: string; sauce: string; price: string; isAvailable: boolean; }
const EMPTY = (pid: string): VarForm => ({ productId: pid, size: '', sauce: '', price: '', isAvailable: true });

export default function AdminProductVariantsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const productId = searchParams.get('productId') ?? '';
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductVariant | null>(null);
  const [form, setForm] = useState<VarForm>(EMPTY(productId));
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: products = [] } = useQuery({ queryKey: ['admin-products'], queryFn: adminMenuApi.getProducts });
  const { data: variants = [], isLoading } = useQuery({
    queryKey: ['admin-variants', productId],
    queryFn: () => adminMenuApi.getVariants(productId ? Number(productId) : undefined),
  });

  const totalPages = Math.ceil(variants.length / itemsPerPage);
  const currentVariants = variants.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const openAdd = () => { setEditing(null); setForm(EMPTY(productId)); setOpen(true); };
  const openEdit = (v: ProductVariant) => {
    setEditing(v);
    setForm({ productId: String(v.productId ?? productId), size: v.size ?? '', sauce: v.sauce ?? '', price: String(v.price), isAvailable: v.isAvailable });
    setOpen(true);
  };
  const set = (k: keyof VarForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.productId || !form.size || !form.price) { toast.error('Vui lòng điền đầy đủ thông tin'); return; }
    const price = Number(form.price);
    if (isNaN(price) || price <= 0) { toast.error('Giá không hợp lệ'); return; }
    setSaving(true);
    try {
      if (editing) {
        await adminMenuApi.updateVariant(editing.id, { size: form.size, sauce: form.sauce, price });
        toast.success('Đã cập nhật biến thể');
      } else {
        await adminMenuApi.createVariant({ productId: Number(form.productId), size: form.size, sauce: form.sauce, price });
        toast.success('Đã tạo biến thể');
      }
      qc.invalidateQueries({ queryKey: ['admin-variants'] });
      setOpen(false);
    } catch { toast.error('Lưu thất bại'); } finally { setSaving(false); }
  };

  const prodName = (id?: number) => products.find((p) => p.id === id)?.name;
  const currentProduct = productId ? products.find((p) => p.id === Number(productId)) : null;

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
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý biến thể</h1>
          {currentProduct && <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>Món: {currentProduct.name}</p>}
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm biến thể</button>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Món ăn</th><th>Size</th><th>Nước sốt</th><th>Giá</th><th></th></tr></thead>
            <tbody>
              {currentVariants.map((v) => (
                <tr key={v.id}>
                  <td style={{ color: 'var(--color-text-secondary)' }}>{prodName(v.productId) ?? '—'}</td>
                  <td className="font-semibold">{v.size ?? '—'}</td>
                  <td>{v.sauce ?? '—'}</td>
                  <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{v.price.toLocaleString('vi-VN')}đ</td>
                  <td><button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(v)}><Pencil size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa biến thể' : 'Thêm biến thể'}>
        <div className="flex flex-col gap-4">
          {!productId && (
            <div>
              <label className="form-label">Món ăn *</label>
              <select className="form-input" value={form.productId} onChange={set('productId')}>
                <option value="">Chọn món ăn...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="form-label">Size *</label>
              <input className="form-input" value={form.size} onChange={set('size')} placeholder="S / M / L" />
            </div>
            <div className="flex-1">
              <label className="form-label">Nước sốt</label>
              <input className="form-input" value={form.sauce} onChange={set('sauce')} placeholder="Original / Spicy..." />
            </div>
          </div>
          <div>
            <label className="form-label">Giá (VNĐ) *</label>
            <input className="form-input" type="number" min="0" value={form.price} onChange={set('price')} placeholder="VD: 45000" />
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
