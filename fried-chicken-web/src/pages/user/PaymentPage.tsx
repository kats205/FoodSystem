import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QrCode, CheckCircle, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { paymentApi } from '../../api/paymentApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export default function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const { data: payment, isLoading } = useQuery({
    queryKey: ['payment', orderId],
    queryFn: () => paymentApi.getByOrderId(Number(orderId)),
    enabled: !!orderId,
  });

  if (isLoading) return <LoadingSpinner text="Đang tải thông tin thanh toán..." />;
  if (!payment) return (
    <div style={{ maxWidth: 600, margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
      <h2 className="text-xl font-bold">Không tìm thấy thông tin thanh toán</h2>
    </div>
  );

  const { vietQR } = payment;
  const qrUrl = `https://img.vietqr.io/image/${vietQR.bankCode}-${vietQR.accountNumber}-${vietQR.template}.png?amount=${vietQR.amount}&addInfo=${encodeURIComponent(vietQR.addInfo)}&accountName=${encodeURIComponent(vietQR.accountName)}`;

  const copyInfo = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success(`Đã sao chép ${label}`));
  };

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '2rem 1.5rem' }}>
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-primary-dark)' }}>
        Thanh toán chuyển khoản
      </h1>
      <p className="mb-8" style={{ color: 'var(--color-text-secondary)' }}>
        Quét mã QR hoặc chuyển khoản theo thông tin bên dưới. Admin sẽ xác nhận thanh toán trong thời gian sớm nhất.
      </p>

      <div className="flex gap-8" style={{ alignItems: 'flex-start' }}>
        {/* QR Code */}
        <div
          className="card flex items-center justify-center"
          style={{ padding: '1.5rem', flexShrink: 0 }}
        >
          <img
            src={qrUrl}
            alt="VietQR"
            style={{ width: 220, height: 220, objectFit: 'contain' }}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
              (e.currentTarget.nextSibling as HTMLElement).style.display = 'flex';
            }}
          />
          <div
            className="flex flex-col items-center gap-2"
            style={{ display: 'none', width: 220, height: 220, color: 'var(--color-text-secondary)' }}
          >
            <QrCode size={48} strokeWidth={1.5} />
            <p className="text-sm text-center">Không thể tải QR. Dùng thông tin bên cạnh để chuyển khoản.</p>
          </div>
        </div>

        {/* Bank info */}
        <div className="flex-1 flex flex-col gap-4">
          {[
            { label: 'Ngân hàng', value: vietQR.bankCode },
            { label: 'Số tài khoản', value: vietQR.accountNumber },
            { label: 'Chủ tài khoản', value: vietQR.accountName },
            { label: 'Số tiền', value: `${vietQR.amount.toLocaleString('vi-VN')}đ` },
            { label: 'Nội dung CK', value: vietQR.addInfo },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {label}
              </p>
              <div className="flex items-center gap-2">
                <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{value}</span>
                <button
                  className="btn-icon"
                  style={{ width: 28, height: 28, border: 'none', color: 'var(--color-text-secondary)' }}
                  onClick={() => copyInfo(value, label)}
                  aria-label={`Sao chép ${label}`}
                >
                  <Copy size={13} />
                </button>
              </div>
            </div>
          ))}

          {/* Status notice */}
          <div
            className="flex items-start gap-2 mt-2"
            style={{
              padding: '12px 14px',
              backgroundColor: '#DBEAFE',
              borderRadius: 'var(--radius-card)',
            }}
          >
            <CheckCircle size={18} style={{ color: '#1E40AF', flexShrink: 0, marginTop: 1 }} />
            <p className="text-sm" style={{ color: '#1E40AF' }}>
              Sau khi chuyển khoản, admin sẽ xác nhận và cập nhật trạng thái đơn hàng của bạn.
            </p>
          </div>

          <button
            id="payment-view-order-btn"
            className="btn-primary w-full mt-2"
            onClick={() => navigate(`/orders/${orderId}`)}
          >
            Xem đơn hàng của tôi
          </button>
        </div>
      </div>
    </div>
  );
}
