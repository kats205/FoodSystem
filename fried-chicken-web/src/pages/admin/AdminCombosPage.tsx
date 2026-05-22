import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminMenuApi } from '../../api/adminApi';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { RefreshButton } from '../../components/common/RefreshButton';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import type { Combo, Product, ProductVariant } from '../../types';

type ComboApiShape = Combo & {
  comboItems?: Array<{
    productId: number;
    productVariantId?: number;
    quantity: number;
    product?: { name?: string };
    productVariant?: { size?: string; sauce?: string };
  }>;
  deletedAt?: string | null;
};
interface ComboItemForm { productVariantId: string; quantity: string; }
interface ComboForm { name: string; description: string; price: string; imageUrl: string; items: ComboItemForm[]; }
const EMPTY: ComboForm = { name: '', description: '', price: '', imageUrl: '', items: [{ productVariantId: '', quantity: '1' }] };

export default function AdminCombosPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Combo | null>(null);
  const [form, setForm] = useState<ComboForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const { data: rawCombos = [], isLoading } = useQuery({ queryKey: ['admin-combos'], queryFn: adminMenuApi.getCombos });
  const { data: products = [] } = useQuery({ queryKey: ['admin-products'], queryFn: adminMenuApi.getProducts });
  const { data: variants = [] } = useQuery({ queryKey: ['admin-variants'], queryFn: () => adminMenuApi.getVariants() });

  const productMap = new Map(products.map((product) => [product.id, product]));
  const variantMap = new Map(variants.map((variant) => [variant.id, variant]));
  const variantOptions = variants
    .map((variant) => ({ variant, product: productMap.get(variant.productId ?? 0) }))
    .filter((item): item is { variant: ProductVariant; product: Product } => Boolean(item.product))
    .sort((a, b) => `${a.product.name} ${a.variant.size ?? ''} ${a.variant.sauce ?? ''}`.localeCompare(`${b.product.name} ${b.variant.size ?? ''} ${b.variant.sauce ?? ''}`));

  const combos = (rawCombos as ComboApiShape[]).map((combo) => ({
    ...combo,
    isAvailable: combo.isAvailable ?? combo.deletedAt == null,
    items: combo.items ?? combo.comboItems?.map((item) => ({
      productId: item.productId,
      productVariantId: item.productVariantId,
      productName: item.product?.name ?? productMap.get(item.productId)?.name ?? `Món #${item.productId}`,
      size: item.productVariant?.size,
      sauce: item.productVariant?.sauce,
      quantity: item.quantity,
    })) ?? [],
  }));

  const { page, setPage, totalPages, pageItems: currentCombos, fillerRows, hasPagination } = useAdminPagination(combos);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (combo: Combo) => {
    setEditing(combo);
    setForm({
      name: combo.name,
      description: combo.description ?? '',
      price: String(combo.price),
      imageUrl: combo.imageUrl ?? '',
      items: combo.items?.map((item) => {
        const fallbackVariant = variants.find((variant) => variant.productId === item.productId);
        return {
          productVariantId: String(item.productVariantId ?? fallbackVariant?.id ?? ''),
          quantity: String(item.quantity),
        };
      }) ?? [{ productVariantId: '', quantity: '1' }],
    });
    setOpen(true);
  };

  const set = (key: keyof ComboForm) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const setItem = (index: number, key: keyof ComboItemForm, value: string) =>
    setForm((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [key]: value };
      return { ...prev, items };
    });

  const addItem = () => setForm((prev) => ({ ...prev, items: [...prev.items, { productVariantId: '', quantity: '1' }] }));
  const removeItem = (index: number) => setForm((prev) => ({ ...prev, items: prev.items.filter((_, itemIndex) => itemIndex !== index) }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.price) { toast.error('Vui lòng nhập tên và giá'); return; }
    const price = Number(form.price);
    if (Number.isNaN(price) || price <= 0) { toast.error('Giá không hợp lệ'); return; }

    const items = form.items
      .filter((item) => item.productVariantId)
      .map((item) => {
        const variant = variantMap.get(Number(item.productVariantId));
        return {
          productId: variant?.productId,
          productVariantId: Number(item.productVariantId),
          quantity: Number(item.quantity) || 1,
        };
      });

    if (items.length === 0) { toast.error('Thêm ít nhất 1 biến thể vào combo'); return; }

    setSaving(true);
    try {
      const payload = { name: form.name, description: form.description || undefined, price, imageUrl: form.imageUrl || undefined, items };
      if (editing) { await adminMenuApi.updateCombo(editing.id, payload); toast.success('Đã cập nhật combo'); }
      else { await adminMenuApi.createCombo(payload); toast.success('Đã tạo combo'); }
      qc.invalidateQueries({ queryKey: ['admin-combos'] });
      setOpen(false);
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); } finally { setSaving(false); }
  };

  const handleToggleAvailability = async (combo: Combo) => {
    try {
      await adminMenuApi.setComboAvailability(combo.id, !combo.isAvailable);
      toast.success(combo.isAvailable ? 'Đã ẩn combo' : 'Đã hiện combo');
      qc.invalidateQueries({ queryKey: ['admin-combos'] });
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); }
  };

  const handleDelete = async (combo: Combo) => {
    if (!window.confirm(`Xóa combo "${combo.name}"?`)) return;
    try {
      await adminMenuApi.deleteCombo(combo.id);
      toast.success('Đã xóa combo');
      qc.invalidateQueries({ queryKey: ['admin-combos'] });
    } catch (err: any) { const errorMsg = err.response?.data?.message || err.response?.data?.detail || (typeof err.response?.data === 'string' ? err.response.data : 'Có lỗi xảy ra'); toast.error(errorMsg); }
  };

  const variantLabel = (variant: ProductVariant, product: Product) => {
    const details = [variant.size, variant.sauce].filter(Boolean).join(' - ');
    return `${product.name}${details ? ` (${details})` : ''}`;
  };

  const comboItemLabel = (item: NonNullable<Combo['items']>[number]) => {
    const details = [item.size, item.sauce].filter(Boolean).join(' - ');
    return `${item.productName}${details ? ` (${details})` : ''}`;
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
        <div className="flex items-center gap-2">
          <RefreshButton queryKeys={[['admin-combos']]} />
          <button className="btn-primary flex items-center gap-2" onClick={openAdd}><Plus size={16} /> Thêm combo</button>
        </div>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="data-table">
          <table>
            <thead><tr><th>Tên combo</th><th>Giá</th><th>Món trong combo</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {currentCombos.map((combo) => (
                <tr key={combo.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {combo.imageUrl ? <img src={combo.imageUrl} alt={combo.name} style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} /> :
                        <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: 'var(--color-canvas-warm)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>CB</div>}
                      <span className="font-semibold">{combo.name}</span>
                    </div>
                  </td>
                  <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{combo.price.toLocaleString('vi-VN')}đ</td>
                  <td style={{ color: 'var(--color-text-secondary)' }}>
                    {combo.items?.length ? combo.items.map((item) => `${comboItemLabel(item)} x${item.quantity}`).join(', ') : 'Chưa có món'}
                  </td>
                  <td><span className={`badge ${combo.isAvailable ? 'badge-completed' : 'badge-cancelled'}`}>{combo.isAvailable ? 'Đang bán' : 'Đã ẩn'}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => openEdit(combo)} title="Sửa"><Pencil size={15} /></button>
                      <button className="btn-icon" style={{ border: 'none' }} onClick={() => handleToggleAvailability(combo)} title={combo.isAvailable ? 'Ẩn combo' : 'Hiện combo'}>
                        {combo.isAvailable ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => handleDelete(combo)} title="Xóa"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {currentCombos.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-secondary)' }}>
                    Chưa có combo nào. Bấm "Thêm combo" để tạo combo mới.
                  </td>
                </tr>
              )}
              <TableFillerRows count={fillerRows} colSpan={5} />
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && hasPagination && (
        <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Sửa combo' : 'Thêm combo'}>
        <div className="flex flex-col gap-4" style={{ maxHeight: '70vh', overflowY: 'auto', overflowX: 'hidden', paddingRight: 2 }}>
          <div>
            <label className="form-label">Tên combo *</label>
            <input className="form-input" value={form.name} onChange={set('name')} placeholder="VD: Combo 2 Người" />
          </div>
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1" style={{ minWidth: 180 }}>
              <label className="form-label">Giá (VNĐ) *</label>
              <input className="form-input" type="number" value={form.price} onChange={set('price')} placeholder="89000" />
            </div>
            <div className="flex-1" style={{ minWidth: 220 }}>
              <label className="form-label">URL Hình ảnh</label>
              <input className="form-input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className="form-label">Mô tả</label>
            <input className="form-input" value={form.description} onChange={set('description')} placeholder="Mô tả ngắn..." />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="form-label" style={{ margin: 0 }}>Biến thể trong combo *</label>
              <button className="btn-secondary btn-sm flex items-center gap-1" onClick={addItem}><Plus size={12} /> Thêm món</button>
            </div>
            {form.items.map((item, index) => (
              <div key={index} className="flex gap-2 mb-2 items-center">
                <select className="form-input flex-1" value={item.productVariantId}
                  onChange={(event) => setItem(index, 'productVariantId', event.target.value)}>
                  <option value="">Chọn biến thể...</option>
                  {variantOptions.map(({ variant, product }) => (
                    <option key={variant.id} value={variant.id}>{variantLabel(variant, product)}</option>
                  ))}
                </select>
                <input className="form-input" style={{ width: 76 }} type="number" min="1" value={item.quantity}
                  onChange={(event) => setItem(index, 'quantity', event.target.value)} placeholder="SL" />
                {form.items.length > 1 && (
                  <button className="btn-icon" style={{ border: 'none', color: 'var(--color-error)' }} onClick={() => removeItem(index)} title="Xóa món"><Trash2 size={15} /></button>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-end mt-2">
            <button className="btn-secondary" onClick={() => setOpen(false)}>Hủy</button>
            <button className="btn-primary" disabled={saving} onClick={handleSave}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
