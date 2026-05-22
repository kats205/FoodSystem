import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';
import type { Category } from '../../types';

interface CatForm { name: string; description: string; isActive: boolean; }
const EMPTY: CatForm = { name: '', description: '', isActive: true };

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CatForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data: cats = [], isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: adminMenuApi.getCategories,
  });

  const { page, setPage, totalPages, pageItems: currentCats, fillerRows, hasPagination } = useAdminPagination(cats);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (c: Category) => { setEditing(c); setForm({ name: c.name, description: c.description ?? '', isActive: c.isActive }); setOpen(true); };
  const set = (k: keyof CatForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Vui lòng nhập tên danh mục'); return; }
    setSaving(true);
    try {
      if (editing) {
        await adminMenuApi.updateCategory(editing.id, { name: form.name, description: form.description || undefined, isActive: form.isActive });
        toast.success('Đã cập nhật danh mục');
      } else {
        await adminMenuApi.createCategory({ name: form.name, description: form.description || undefined, isActive: form.isActive });
        toast.success('Đã tạo danh mục');
      }
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setOpen(false);
    } catch (err: any) { 
      const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra');
      toast.error(errorMsg); 
    } finally { setSaving(false); }
  };

  const handleDelete = async (category: Category) => {
    if (!window.confirm(`Xóa danh mục "${category.name}"? Các món trong danh mục này cũng sẽ bị ẩn.`)) return;
    try {
      await adminMenuApi.deleteCategory(category.id);
      toast.success('Đã xóa danh mục');
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err: any) { 
      const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra');
      toast.error(errorMsg); 
    }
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
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý danh mục</h1>
        <div className="flex items-center gap-2">
          <RefreshButton queryKeys={[['admin-categories']]} />
          <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm danh mục</button>
        </div>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead>
              <tr><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th></th></tr>
            </thead>
            <tbody>
              {currentCats.map((c) => (
                <tr key={c.id}>
                  <td className="font-semibold">{c.name}</td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>{c.description ?? '—'}</td>
                  <td>
                    <span className={`badge ${c.isActive ? 'badge-completed' : 'badge-cancelled'}`}>
                      {c.isActive ? 'Hoạt động' : 'Ẩn'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(c)} title="Sửa"><Pencil size={15} /></button>
                      <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => handleDelete(c)} title="Xóa"><Trash2 size={15} /></button>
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa danh mục' : 'Thêm danh mục'}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="form-label">Tên danh mục *</label>
            <input className="form-input" value={form.name} onChange={set('name')} placeholder="VD: Gà rán" />
          </div>
          <div>
            <label className="form-label">Mô tả</label>
            <input className="form-input" value={form.description} onChange={set('description')} placeholder="Mô tả ngắn..." />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="cat-active" checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} />
            <label htmlFor="cat-active" className="form-label" style={{ margin: 0 }}>Hiển thị (Active)</label>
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
