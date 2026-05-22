import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Settings, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';
import type { Product } from '../../types';

interface ProdForm { categoryId: string; name: string; description: string; imageUrl: string; isAvailable: boolean; }
const EMPTY: ProdForm = { categoryId: '', name: '', description: '', imageUrl: '', isAvailable: true };

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProdForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data: products = [], isLoading } = useQuery({ queryKey: ['admin-products'], queryFn: adminMenuApi.getProducts });
  const { data: categories = [] } = useQuery({ queryKey: ['admin-categories'], queryFn: adminMenuApi.getCategories });

  const { page, setPage, totalPages, pageItems: currentProducts, fillerRows, hasPagination } = useAdminPagination(products);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ categoryId: String(p.categoryId ?? ''), name: p.name, description: p.description ?? '', imageUrl: p.imageUrl ?? '', isAvailable: p.isAvailable });
    setOpen(true);
  };
  const set = (k: keyof ProdForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.categoryId) { toast.error('Vui lòng nhập tên và chọn danh mục'); return; }
    setSaving(true);
    try {
      const payload = { categoryId: Number(form.categoryId), name: form.name, description: form.description || undefined, imageUrl: form.imageUrl || undefined, isAvailable: form.isAvailable };
      if (editing) { await adminMenuApi.updateProduct(editing.id, payload); toast.success('Đã cập nhật'); }
      else { await adminMenuApi.createProduct(payload); toast.success('Đã tạo món ăn'); }
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      setOpen(false);
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); } finally { setSaving(false); }
  };

  const catName = (id?: number) => categories.find((c) => c.id === id)?.name ?? '—';

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Xóa món "${product.name}"? Các biến thể của món này cũng sẽ bị ẩn.`)) return;
    try {
      await adminMenuApi.deleteProduct(product.id);
      toast.success('Đã xóa món ăn');
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      qc.invalidateQueries({ queryKey: ['admin-variants'] });
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); }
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
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý món ăn</h1>
        <div className="flex items-center gap-2">
          <RefreshButton queryKeys={[['admin-products'], ['admin-categories']]} />
          <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm món ăn</button>
        </div>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead>
              <tr><th>Tên món</th><th>Danh mục</th><th>Trạng thái</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {currentProducts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: 'var(--color-canvas-warm)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🍗</div>
                      )}
                      <span className="font-semibold">{p.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>{catName(p.categoryId)}</td>
                  <td>
                    <span className={`badge ${p.isAvailable ? 'badge-completed' : 'badge-cancelled'}`}>
                      {p.isAvailable ? 'Đang bán' : 'Tạm ẩn'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(p)} title="Sửa"><Pencil size={15} /></button>
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => navigate(`/admin/product-variants?productId=${p.id}`)} title="Quản lý biến thể"><Settings size={15} /></button>
                      <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => handleDelete(p)} title="Xóa"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              <TableFillerRows count={fillerRows} colSpan={4} />
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && hasPagination && (
        <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa món ăn' : 'Thêm món ăn'}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Danh mục *</label>
            <select className="form-input" value={form.categoryId} onChange={set('categoryId')}>
              <option value="">Chọn danh mục...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Tên món ăn *</label>
            <input className="form-input" value={form.name} onChange={set('name')} placeholder="VD: Gà rán giòn" />
          </div>
          <div>
            <label className="form-label">Mô tả</label>
            <input className="form-input" value={form.description} onChange={set('description')} placeholder="Mô tả ngắn..." />
          </div>
          <div>
            <label className="form-label">URL Hình ảnh</label>
            <input className="form-input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="prod-active" checked={form.isAvailable}
              onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))} />
            <label htmlFor="prod-active" className="form-label" style={{ margin: 0 }}>Đang bán (Available)</label>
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
