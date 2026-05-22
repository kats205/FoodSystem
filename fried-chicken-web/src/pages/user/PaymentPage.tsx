import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QrCode, CheckCircle, Copy, Timer, PartyPopper, Phone, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { paymentApi } from '../../api/paymentApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { getStoredUser } from '../../utils/auth';
import { useSignalR } from '../../hooks/useSignalR';
import type { AppNotification } from '../../types';

const REDIRECT_SECONDS = 5;

export default function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const user = getStoredUser();
  const queryClient = useQueryClient();

  // ── Track status transition to distinguish "Just Paid" vs "Reviewing" ───
  const initialStatusRef = useRef<string | undefined>(undefined);
  const [isJustPaid, setIsJustPaid] = useState(false);

  // ── Countdown state khi đơn đã PAID ─────────────────────────────────────────
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Fetch payment – poll 5s làm fallback khi SignalR bị mất kết nối ──────────
  const { data: payment, isLoading } = useQuery({
    queryKey: ['payment', orderId],
    queryFn: () => paymentApi.getByOrderId(Number(orderId)),
    enabled: !!orderId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'PAID' || status === 'FAILED') return false;
      return 5000; // Fallback poll mỗi 5 giây
    },
  });

  useEffect(() => {
    if (payment && !initialStatusRef.current) {
      initialStatusRef.current = payment.status;
    }
    
    if (payment?.status === 'PAID' && initialStatusRef.current === 'PENDING') {
      setIsJustPaid(true);
    }
  }, [payment]);

  // ── SignalR: refetch ngay khi backend xác nhận thanh toán ─────────────────────
  const handleNotification = useCallback((notification: AppNotification) => {
    if (
      notification.type === 'PAYMENT_SUCCESS' &&
      notification.referenceType === 'ORDER' &&
      notification.referenceId === Number(orderId)
    ) {
      // Invalidate cache ngay → React Query refetch → hiện màn thành công
      queryClient.invalidateQueries({ queryKey: ['payment', orderId] });
    }
  }, [orderId, queryClient]);

  useSignalR(handleNotification);

  // ── Timer hết hạn (chỉ khi PENDING) ──────────────────────────────────────────
  const [timeLeft, setTimeLeft] = useState<number | null>(null);


  useEffect(() => {
    if (!payment || payment.status !== 'PENDING') return;

    const expiryTime = parseApiDate(payment.expiresAt).getTime();
    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, expiryTime - now);
      setTimeLeft(diff);
      if (diff === 0) {
        // Kiểm tra lại 1 lần cuối trước khi redirect — tránh race với webhook
        paymentApi.getByOrderId(Number(orderId)).then((latest) => {
          if (latest.status === 'PAID') {
            // Đã thanh toán xong, cập nhật cache → màn PAID sẽ render
            queryClient.setQueryData(['payment', orderId], latest);
          } else {
            toast.error('Đơn hàng đã hết hạn thanh toán và bị huỷ');
            navigate(`/orders/${orderId}`);
          }
        }).catch(() => {
          toast.error('Đơn hàng đã hết hạn thanh toán và bị huỷ');
          navigate(`/orders/${orderId}`);
        });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [payment, navigate, orderId, queryClient]);


  // ── Countdown redirect sau khi PAID ──────────────────────────────────────────
  useEffect(() => {
    if (payment?.status !== 'PAID' || !isJustPaid) return;

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        const next = prev <= 1 ? 0 : prev - 1;
        if (next === 0) {
          clearInterval(countdownRef.current!);
          navigate('/menu');
        }
        return next === 0 ? 0 : next;
      });
    }, 1000);

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [payment?.status, isJustPaid, navigate]);


  // ── Loading ───────────────────────────────────────────────────────────────────
  if (isLoading) return <LoadingSpinner text="Đang tải thông tin thanh toán..." />;
  if (!payment) return (
    <div style={{ maxWidth: 600, margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
      <h2 className="text-xl font-bold">Không tìm thấy thông tin thanh toán</h2>
    </div>
  );

  // ── Màn hình THANH TOÁN THÀNH CÔNG HOẶC CHI TIẾT THANH TOÁN ─────────────────
  if (payment.status === 'PAID') {
    if (!isJustPaid) {
      return (
        <div style={{ maxWidth: 800, margin: '4rem auto', padding: '0 1.5rem' }}>
          <button
            className="flex items-center gap-1 text-sm mb-6"
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
            onClick={() => navigate(`/orders/${orderId}`)}
          >
            <ChevronLeft size={16} /> Quay lại chi tiết đơn hàng
          </button>
          <div className="card" style={{ padding: '2rem' }}>
            <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-text-primary)' }}>Chi tiết thanh toán</h1>
            <div className="flex flex-col gap-4">
              <div className="flex justify-between pb-3 border-b border-gray-100">
                <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Mã đơn hàng</span>
                <span className="font-bold">#{payment.orderId}</span>
              </div>
              <div className="flex justify-between pb-3 border-b border-gray-100">
                <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Phương thức</span>
                <span className="font-bold">{payment.method === 'VIETQR' ? 'Chuyển khoản VietQR' : payment.method}</span>
              </div>
              <div className="flex justify-between pb-3 border-b border-gray-100">
                <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Số tiền</span>
                <span className="font-bold text-green-600">{payment.amount.toLocaleString('vi-VN')}đ</span>
              </div>
              <div className="flex justify-between pb-3 border-b border-gray-100">
                <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Trạng thái</span>
                <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Đã thanh toán</span>
              </div>
              {payment.transactionCode && (
                <div className="flex justify-between pb-3 border-b border-gray-100">
                  <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Mã giao dịch</span>
                  <span className="font-bold">{payment.transactionCode}</span>
                </div>
              )}
              {payment.paidAt && (
                <div className="flex justify-between pb-3 border-b border-gray-100">
                  <span className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Thời gian thanh toán</span>
                  <span className="font-bold">
                    {new Date(parseApiDate(payment.paidAt)).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
      }}>
        <div
          className="card"
          style={{
            maxWidth: 520,
            width: '100%',
            padding: '3rem 2.5rem',
            textAlign: 'center',
            background: 'linear-gradient(135deg, #fff8f0 0%, #fff 60%)',
            border: '2px solid #fdba74',
            boxShadow: '0 20px 60px rgba(234,88,12,0.12)',
            borderRadius: '1.5rem',
            animation: 'fadeInUp 0.5s ease',
          }}
        >
          {/* Icon thành công */}
          <div style={{
            width: 88,
            height: 88,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            boxShadow: '0 8px 24px rgba(34,197,94,0.35)',
            animation: 'popIn 0.4s cubic-bezier(0.34,1.56,0.64,1) 0.1s both',
          }}>
            <CheckCircle size={44} color="#fff" strokeWidth={2.5} />
          </div>

          {/* Tiêu đề */}
          <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <PartyPopper size={22} style={{ color: '#ea580c' }} />
            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#15803d',
                letterSpacing: '-0.01em',
              }}
            >
              Đặt hàng thành công!
            </h1>
            <PartyPopper size={22} style={{ color: '#ea580c', transform: 'scaleX(-1)' }} />
          </div>

          <p style={{ color: '#6b7280', marginBottom: '1.75rem', fontSize: '1rem', lineHeight: 1.6 }}>
            Cảm ơn bạn đã tin tưởng đặt hàng. Chúng tôi đã nhận được thanh toán và đang chuẩn bị đơn hàng cho bạn.
          </p>

          {/* Thông tin đơn + SĐT */}
          <div style={{
            background: '#f0fdf4',
            border: '1.5px solid #bbf7d0',
            borderRadius: '1rem',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.75rem',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#6b7280', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mã đơn hàng</span>
              <span style={{ color: '#111827', fontWeight: 800, fontSize: '1.1rem' }}>#{payment.orderId}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#6b7280', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Số tiền</span>
              <span style={{ color: '#15803d', fontWeight: 800, fontSize: '1.1rem' }}>
                {payment.amount.toLocaleString('vi-VN')}đ
              </span>
            </div>
            {user?.phone && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#6b7280', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <Phone size={13} />
                  Số điện thoại
                </span>
                <span style={{ color: '#111827', fontWeight: 700, fontSize: '1rem' }}>{user.phone}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#6b7280', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trạng thái</span>
              <span style={{
                background: '#dcfce7',
                color: '#15803d',
                fontWeight: 700,
                fontSize: '0.85rem',
                padding: '3px 12px',
                borderRadius: 999,
                border: '1px solid #bbf7d0',
              }}>
                Chờ xác nhận
              </span>
            </div>
          </div>

          {/* Chú ý giao hàng */}
          <div style={{
            background: '#fff7ed',
            border: '1.5px solid #fed7aa',
            borderRadius: '0.75rem',
            padding: '1rem 1.25rem',
            marginBottom: '2rem',
            textAlign: 'left',
          }}>
            <p style={{ color: '#9a3412', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
              📦 Đơn hàng của bạn đang chờ nhà bếp xác nhận. Chúng tôi sẽ liên hệ qua số điện thoại khi hàng được giao.
            </p>
          </div>

          {/* Nút xem đơn hàng */}
          <button
            id="payment-success-view-order-btn"
            className="btn-primary w-full mb-3"
            style={{ fontSize: '1rem', padding: '0.75rem' }}
            onClick={() => navigate(`/orders/${orderId}`)}
          >
            Xem chi tiết đơn hàng
          </button>

          {/* Countdown redirect */}
          <p style={{ color: '#9ca3af', fontSize: '0.875rem', marginTop: '0.75rem' }}>
            Tự động chuyển về trang menu sau{' '}
            <span style={{ color: '#ea580c', fontWeight: 700, fontSize: '1rem' }}>{countdown}s</span>
          </p>
        </div>

        <style>{`
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(24px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          @keyframes popIn {
            from { opacity: 0; transform: scale(0.5); }
            to   { opacity: 1; transform: scale(1); }
          }
        `}</style>
      </div>
    );
  }

  // ── Màn hình QR chờ thanh toán (status = PENDING) ────────────────────────────
  const { vietQR } = payment;
  if (!vietQR) {
    return (
      <div style={{ maxWidth: 600, margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
        <CheckCircle size={48} style={{ color: 'var(--color-success)', margin: '0 auto 1rem' }} />
        <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>Không cần thanh toán QR</h2>
        <p className="mt-2" style={{ color: 'var(--color-text-secondary)' }}>Đơn nhận tại cửa hàng sẽ thanh toán trực tiếp tại quầy.</p>
        <button className="btn-primary mt-6" onClick={() => navigate(`/orders/${orderId}`)}>
          Xem đơn hàng
        </button>
      </div>
    );
  }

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
            Quét mã QR hoặc chuyển khoản theo thông tin bên dưới. Hệ thống sẽ tự động xác nhận sau khi nhận tiền.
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

          {/* Trạng thái chờ — pulsing */}
          <div
            className="flex items-start gap-3 mt-4"
            style={{
              padding: '16px 20px',
              backgroundColor: '#DBEAFE',
              borderRadius: 'var(--radius-card)',
            }}
          >
            <span style={{ fontSize: 20, animation: 'pulse 1.5s infinite' }}>⏳</span>
            <div>
              <p className="text-base font-semibold" style={{ color: '#1E40AF' }}>
                Đang chờ xác nhận thanh toán...
              </p>
              <p className="text-sm mt-1" style={{ color: '#3B82F6' }}>
                Trang sẽ tự động cập nhật sau mỗi 5 giây. Vui lòng không đóng cửa sổ này.
              </p>
            </div>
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

function parseApiDate(value?: string) {
  if (!value) return new Date(Date.now() + 10 * 60 * 1000);
  const hasTimezone = /z$|[+-]\d{2}:\d{2}$/i.test(value);
  return new Date(hasTimezone ? value : `${value}Z`);
}
