import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import type { DeliveryZone } from '../../types';

interface Props {
  selected: DeliveryZone | null;
  onSelect: (zone: DeliveryZone) => void;
}

export function DeliveryZoneSelect({ selected, onSelect }: Props) {
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi.getDeliveryZones()
      .then((data) => { setZones(data); if (data.length > 0 && !selected) onSelect(data[0]); })
      .catch(() => { /* ignore */ })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Đang tải...</p>;
  if (zones.length === 0) return <p className="text-sm" style={{ color: 'var(--color-error)' }}>Hiện chưa có khu vực giao hàng</p>;

  return (
    <div>
      <label className="form-label">
        <MapPin size={14} className="inline mr-1" />
        Khu vực giao hàng
      </label>
      <select
        id="delivery-zone-select"
        className="form-input"
        value={selected?.id ?? ''}
        onChange={(e) => {
          const zone = zones.find((z) => z.id === Number(e.target.value));
          if (zone) onSelect(zone);
        }}
      >
        {zones.map((z) => (
          <option key={z.id} value={z.id}>
            {z.name} — phí ship: {z.shippingFee.toLocaleString('vi-VN')}đ
          </option>
        ))}
      </select>
    </div>
  );
}
