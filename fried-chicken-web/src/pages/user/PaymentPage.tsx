import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QrCode, CheckCircle, Copy, Timer } from 'lucide-react';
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

  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!payment || payment.status !== 'PENDING') return;

    const expiryTime = new Date(payment.createdAt).getTime() + 10 * 60 * 1000;
    
    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, expiryTime - now);
      setTimeLeft(diff);

      if (diff === 0) {
        toast.error('Đơn hàng đã hết hạn thanh toán và bị huỷ');
        navigate(`/orders/${orderId}`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [payment, navigate, orderId]);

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
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '2rem 1.5rem' }}>
      <div className="flex justify-between items-start mb-10">
        <div>
          <h1 className="text-3xl font-bold mb-3" style={{ color: 'var(--color-primary-dark)' }}>
            Thanh toán chuyển khoản
          </h1>
          <p className="text-lg" style={{ color: 'var(--color-text-secondary)' }}>
            Quét mã QR hoặc chuyển khoản theo thông tin bên dưới. Admin sẽ xác nhận thanh toán trong thời gian sớm nhất.
          </p>
        </div>
        {timeLeft !== null && payment.status === 'PENDING' && (
          <div className="flex flex-col items-end flex-shrink-0 ml-6">
            <div className="flex items-center gap-2 bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold">
              <Timer size={20} />
              <span className="text-xl">
                {Math.floor(timeLeft / 60000)}:{(Math.floor((timeLeft % 60000) / 1000)).toString().padStart(2, '0')}
              </span>
            </div>
            <span className="text-sm font-semibold text-red-500 mt-2">Thời gian giữ đơn</span>
          </div>
        )}
      </div>

      <div className="flex gap-10 items-stretch">
        {/* QR Code */}
        <div
          className="card flex items-center justify-center"
          style={{ padding: '1.5rem', flexShrink: 0, width: 380 }}
        >
          <img
            src={qrUrl}
            alt="VietQR"
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
              (e.currentTarget.nextSibling as HTMLElement).style.display = 'flex';
            }}
          />
          <div
            className="flex flex-col items-center gap-2 justify-center"
            style={{ display: 'none', width: '100%', aspectRatio: '1/1', color: 'var(--color-text-secondary)' }}
          >
            <QrCode size={48} strokeWidth={1.5} />
            <p className="text-sm text-center">Không thể tải QR. Dùng thông tin bên cạnh để chuyển khoản.</p>
          </div>
        </div>

        {/* Bank info */}
        <div className="flex-1 flex flex-col justify-between py-3 gap-3">
          {[
            { label: 'Ngân hàng', value: vietQR.bankCode },
            { label: 'Số tài khoản', value: vietQR.accountNumber },
            { label: 'Chủ tài khoản', value: vietQR.accountName },
            { label: 'Số tiền', value: `${vietQR.amount.toLocaleString('vi-VN')}đ` },
            { label: 'Nội dung CK', value: vietQR.addInfo },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {label}
              </p>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>{value}</span>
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
            className="flex items-start gap-3 mt-4"
            style={{
              padding: '16px 20px',
              backgroundColor: '#DBEAFE',
              borderRadius: 'var(--radius-card)',
            }}
          >
            <CheckCircle size={24} style={{ color: '#1E40AF', flexShrink: 0, marginTop: 2 }} />
            <p className="text-base" style={{ color: '#1E40AF', lineHeight: 1.5 }}>
              Sau khi chuyển khoản, admin sẽ xác nhận và cập nhật trạng thái đơn hàng của bạn.
            </p>
          </div>

          <button
            id="payment-view-order-btn"
            className="btn-primary w-full mt-4 text-lg py-3"
            onClick={() => navigate(`/orders/${orderId}`)}
          >
            Xem đơn hàng của tôi
          </button>
        </div>
      </div>
    </div>
  );
}
