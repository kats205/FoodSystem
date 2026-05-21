import { useEffect, useRef, useState } from 'react';
import type { TransitionEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Copy, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { voucherApi } from '../../api/voucherApi';

export function VoucherSlider() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(1);
  const [transitionEnabled, setTransitionEnabled] = useState(true);

  const { data: vouchers = [] } = useQuery({
    queryKey: ['vouchers', 'active'],
    queryFn: voucherApi.getActiveVouchers,
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (pausedRef.current || vouchers.length <= 1) return;
      slideRight();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [vouchers.length, visibleCount]);

  useEffect(() => {
    const updateVisibleCount = () => {
      const el = viewportRef.current;
      if (!el) return;

      const count = Math.max(1, Math.min(4, Math.floor((el.clientWidth + SLIDE_GAP) / SLIDE_STEP)));
      setVisibleCount(count);
    };

    updateVisibleCount();

    const observer = new ResizeObserver(updateVisibleCount);
    if (viewportRef.current) observer.observe(viewportRef.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const maxIndex = getMaxIndex(vouchers.length, visibleCount);
    setSlideIndex((current) => Math.min(current, maxIndex));
  }, [vouchers.length, visibleCount]);

  const slideBy = (direction: 1 | -1) => {
    const maxIndex = getMaxIndex(vouchers.length, visibleCount);
    if (maxIndex === 0) return;

    if (direction > 0) {
      slideRight();
      return;
    }

    setTransitionEnabled(true);
    setSlideIndex((current) => clamp(current - 1, 0, maxIndex));
  };

  const slideRight = () => {
    const maxIndex = getMaxLoopIndex(vouchers.length, visibleCount);
    if (maxIndex === 0) return;

    setTransitionEnabled(true);
    setSlideIndex((current) => Math.min(current + 1, maxIndex));
  };

  const handleSlideTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.currentTarget !== event.target) return;
    if (slideIndex < vouchers.length || getMaxLoopIndex(vouchers.length, visibleCount) === 0) return;

    setTransitionEnabled(false);
    setSlideIndex(0);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setTransitionEnabled(true));
    });
  };

  const copyCode = async (code: string) => {
    try {
      await writeClipboard(code);
      toast.success(`Đã lưu mã giảm giá ${code} vào clipboard`);
    } catch {
      toast.error('Không thể sao chép mã. Vui lòng thử lại.');
    }
  };

  if (vouchers.length === 0) return null;

  const sliderVouchers = vouchers.length > visibleCount
    ? [...vouchers, ...vouchers.slice(0, visibleCount)]
    : vouchers;

  return (
    <section className="mb-8" aria-label="Danh sách voucher">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
          <Tag size={20} style={{ color: 'var(--color-primary)' }} />
          Ưu đãi đang có
        </h2>
        <div className="flex gap-2">
          <button className="btn-icon" onClick={() => slideBy(-1)} aria-label="Voucher trước">
            <ChevronLeft size={16} />
          </button>
          <button className="btn-icon" onClick={() => slideBy(1)} aria-label="Voucher tiếp theo">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        onFocus={() => { pausedRef.current = true; }}
        onBlur={() => { pausedRef.current = false; }}
        className="voucher-slider-viewport"
      >
        <div
          className="voucher-slider-track"
          onTransitionEnd={handleSlideTransitionEnd}
          style={{
            transform: `translate3d(-${slideIndex * SLIDE_STEP}px, 0, 0)`,
            transition: transitionEnabled ? undefined : 'none',
          }}
        >
          {sliderVouchers.map((voucher, index) => (
            <article
              key={`${voucher.id}-${index}`}
              className="card voucher-card"
              style={{
                border: voucher.canCopy ? '1px solid rgba(220,38,38,0.25)' : '1px solid var(--color-border)',
                animationDelay: `${Math.min(index, 4) * 70}ms`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>MÃ</div>
                  <div className="text-xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>{voucher.code}</div>
                </div>
                <button
                  className="btn-icon"
                  onClick={() => copyCode(voucher.code)}
                  aria-label={`Sao chép mã ${voucher.code}`}
                  title="Sao chép mã giảm giá"
                >
                  <Copy size={15} />
                </button>
              </div>

              <p className="text-sm mt-3" style={{ color: 'var(--color-text-primary)', lineHeight: 1.45 }}>
                {voucher.conditionText}
              </p>

              <p className="text-xs mt-3" style={{ color: 'var(--color-text-secondary)' }}>
                Lượt còn lại: {voucher.remainingUsage == null ? 'Không giới hạn' : voucher.remainingUsage.toLocaleString('vi-VN')}
              </p>

              {!voucher.canCopy && voucher.disabledReason && (
                <p className="text-xs mt-3" style={{ color: 'var(--color-warning)' }}>
                  {voucher.disabledReason}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const CARD_WIDTH = 270;
const SLIDE_GAP = 16;
const SLIDE_STEP = CARD_WIDTH + SLIDE_GAP;

function getMaxIndex(total: number, visibleCount: number) {
  return Math.max(0, total - visibleCount);
}

function getMaxLoopIndex(total: number, visibleCount: number) {
  return total > visibleCount ? total : 0;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

async function writeClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.top = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  try {
    const copied = document.execCommand('copy');
    if (!copied) throw new Error('copy failed');
  } finally {
    document.body.removeChild(textarea);
  }
}
