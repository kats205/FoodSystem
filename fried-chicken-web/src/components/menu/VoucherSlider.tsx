import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Copy, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { voucherApi } from '../../api/voucherApi';
import type { VoucherDisplay } from '../../types';

const CARD_WIDTH = 270;
const SLIDE_GAP = 16;
const SLIDE_STEP = CARD_WIDTH + SLIDE_GAP;
const AUTO_INTERVAL = 5000;
const TRANSITION = 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)';

export function VoucherSlider() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  // currentIndex tracks position in DOM without React re-renders
  const currentIndexRef = useRef(0);
  // isAnimating prevents stacking clicks mid-transition
  const isAnimatingRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [visibleCount, setVisibleCount] = useState(4);

  const { data: vouchers = [] } = useQuery({
    queryKey: ['vouchers', 'active'],
    queryFn: voucherApi.getActiveVouchers,
  });

  const canSlide = vouchers.length > visibleCount;

  // Build list only when the carousel has hidden items to reveal.
  const { displayList, clonesBefore } = useMemo(() => {
    if (!canSlide) return { displayList: vouchers, clonesBefore: 0 };
    const cloneCount = Math.min(vouchers.length, visibleCount + 1);
    const before = vouchers.slice(-cloneCount);
    const after = vouchers.slice(0, cloneCount);
    return {
      displayList: [...before, ...vouchers, ...after],
      clonesBefore: cloneCount,
    };
  }, [canSlide, vouchers, visibleCount]);

  // Jump DOM directly without React re-render
  const jumpTo = useCallback((index: number, withTransition: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    if (!withTransition) {
      track.style.transition = 'none';
    } else {
      track.style.transition = TRANSITION;
    }
    currentIndexRef.current = index;
    track.style.transform = `translate3d(-${index * SLIDE_STEP}px, 0, 0)`;
  }, []);

  // Initialize position to start of real items, or reset when all vouchers fit.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    isAnimatingRef.current = false;
    track.style.transition = 'none';

    if (!canSlide) {
      track.style.transform = 'translate3d(0, 0, 0)';
      currentIndexRef.current = 0;
      return;
    }

    track.style.transform = `translate3d(-${clonesBefore * SLIDE_STEP}px, 0, 0)`;
    currentIndexRef.current = clonesBefore;
  }, [canSlide, vouchers.length, clonesBefore]);

  // Handle transitionend: if we slid into clone territory, jump to real item silently
  const handleTransitionEnd = useCallback((e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current || e.propertyName !== 'transform') return;
    if (!canSlide) return;
    isAnimatingRef.current = false;

    const realEnd = clonesBefore + vouchers.length; // first clone-after index

    if (currentIndexRef.current >= realEnd) {
      // Slid into after-clones → jump to corresponding real item
      const newIndex = clonesBefore + (currentIndexRef.current - realEnd) % vouchers.length;
      jumpTo(newIndex, false);
    } else if (currentIndexRef.current < clonesBefore) {
      // Slid into before-clones → jump to corresponding real item from the end
      const newIndex = realEnd - clonesBefore + currentIndexRef.current;
      jumpTo(newIndex, false);
    }
    // Force reflow so browser applies the no-transition jump before next frame
    void trackRef.current?.offsetHeight;
  }, [canSlide, vouchers.length, clonesBefore, jumpTo]);

  const slideTo = useCallback((direction: 1 | -1) => {
    if (!canSlide) return;
    if (isAnimatingRef.current) return; // block click during animation
    isAnimatingRef.current = true;
    jumpTo(currentIndexRef.current + direction, true);
  }, [canSlide, jumpTo]);

  // Auto-slide interval
  useEffect(() => {
    if (!canSlide) return;
    intervalRef.current = setInterval(() => {
      if (pausedRef.current) return;
      if (isAnimatingRef.current) return;
      isAnimatingRef.current = true;
      jumpTo(currentIndexRef.current + 1, true);
    }, AUTO_INTERVAL);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [canSlide, jumpTo]);

  // ResizeObserver for visible count
  useEffect(() => {
    const updateVisible = () => {
      const el = viewportRef.current;
      if (!el) return;
      const count = Math.max(1, Math.min(4, Math.floor((el.clientWidth + SLIDE_GAP) / SLIDE_STEP)));
      setVisibleCount(count);
    };
    updateVisible();
    const obs = new ResizeObserver(updateVisible);
    if (viewportRef.current) obs.observe(viewportRef.current);
    return () => obs.disconnect();
  }, []);

  const copyCode = async (code: string) => {
    try {
      await writeClipboard(code);
      toast.success(`Đã lưu mã giảm giá ${code} vào clipboard`);
    } catch {
      toast.error('Không thể sao chép mã. Vui lòng thử lại.');
    }
  };

  if (vouchers.length === 0) return null;

  return (
    <section className="mb-8" aria-label="Danh sách voucher">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
          <Tag size={20} style={{ color: 'var(--color-primary)' }} />
          Ưu đãi đang có
        </h2>
        {canSlide && (
          <div className="flex gap-2">
            <button className="btn-icon" onClick={() => slideTo(-1)} aria-label="Voucher trước">
              <ChevronLeft size={16} />
            </button>
            <button className="btn-icon" onClick={() => slideTo(1)} aria-label="Voucher tiếp theo">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={viewportRef}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        onFocus={() => { pausedRef.current = true; }}
        onBlur={() => { pausedRef.current = false; }}
        className={`voucher-slider-viewport${canSlide ? '' : ' voucher-slider-viewport--static'}`}
      >
        <div
          ref={trackRef}
          className="voucher-slider-track"
          onTransitionEnd={handleTransitionEnd}
          style={{ transform: 'translate3d(0, 0, 0)' }}
        >
          {displayList.map((voucher, index) => (
            <VoucherCard
              key={`${voucher.id}-${index}`}
              voucher={voucher}
              onCopy={copyCode}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// Extracted to avoid re-defining component in render
function VoucherCard({ voucher, onCopy }: { voucher: VoucherDisplay; onCopy: (code: string) => void }) {
  return (
    <article
      className="card voucher-card"
      style={{
        border: voucher.canCopy ? '1px solid rgba(220,38,38,0.25)' : '1px solid var(--color-border)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>MÃ</div>
          <div className="text-xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>{voucher.code}</div>
        </div>
        <button
          className="btn-icon"
          onClick={() => onCopy(voucher.code)}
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
  );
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
