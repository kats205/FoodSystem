import { useState } from 'react';
import { Tag, X } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import type { VoucherValidateResponse } from '../../types';
import { toast } from 'sonner';

interface Props {
  orderType: 'DELIVERY' | 'PICKUP';
  deliveryZoneId?: number;
  onApply: (result: VoucherValidateResponse | null) => void;
}

export function VoucherInput({ orderType, deliveryZoneId, onApply }: Props) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState<VoucherValidateResponse | null>(null);

  const handleApply = async () => {
    if (!code.trim()) return;
    if (orderType === 'DELIVERY' && !deliveryZoneId) {
      toast.error('Vui lòng chọn khu vực giao hàng trước khi áp dụng voucher');
      return;
    }
    setLoading(true);
    try {
      const res = await orderApi.validateVoucher(code.trim(), orderType, deliveryZoneId);
      res.code = code.trim();
      setApplied(res);
      onApply(res);
      toast.success(`Áp dụng voucher thành công! Giảm ${res.discountAmount.toLocaleString('vi-VN')}đ`);
    } catch {
      toast.error('Mã voucher không hợp lệ hoặc đã hết hạn');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setCode('');
    setApplied(null);
    onApply(null);
  };

  if (applied) {
    return (
      <div
        className="flex items-center justify-between gap-3"
        style={{
          padding: '10px 14px',
          backgroundColor: '#D1FAE5',
          borderRadius: 'var(--radius-card)',
          border: '1px solid #6EE7B7',
        }}
      >
        <div className="flex items-center gap-2">
          <Tag size={16} style={{ color: '#065F46' }} />
          <span className="font-semibold text-sm" style={{ color: '#065F46' }}>
            {code.toUpperCase()} — Giảm {applied.discountAmount.toLocaleString('vi-VN')}đ
          </span>
        </div>
        <button onClick={handleRemove} className="btn-icon" style={{ border: 'none', color: '#065F46', width: 24, height: 24 }}>
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div>
      <label className="form-label">Mã giảm giá</label>
      <div className="flex gap-2">
        <input
          id="voucher-code-input"
          type="text"
          className="form-input"
          placeholder="Nhập mã voucher..."
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => { if (e.key === 'Enter') handleApply(); }}
          disabled={loading}
        />
        <button
          className="btn-secondary"
          onClick={handleApply}
          disabled={loading || !code.trim()}
          style={{ flexShrink: 0, opacity: loading || !code.trim() ? 0.6 : 1 }}
        >
          {loading ? '...' : 'Áp dụng'}
        </button>
      </div>
    </div>
  );
}
