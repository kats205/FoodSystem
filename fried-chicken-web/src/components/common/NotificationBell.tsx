import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';
import { useSignalR } from '../../hooks/useSignalR';
import type { AppNotification } from '../../types';

export function NotificationBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // ── Click-outside: đóng popup khi click ra ngoài ─────────────────────────────
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationApi.getNotifications,
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: notificationApi.getUnreadCount,
  });

  const handleRealtimeNotification = useCallback((notification: AppNotification) => {
    queryClient.setQueryData<AppNotification[]>(['notifications'], (old = []) => [notification, ...old].slice(0, 30));
    queryClient.setQueryData<number>(['notifications', 'unread-count'], (old = 0) => old + 1);
  }, [queryClient]);

  useSignalR(handleRealtimeNotification);

  const markRead = useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  const handleClickNotification = (notification: AppNotification) => {
    if (!notification.isRead) markRead.mutate(notification.id);
    if (notification.referenceType === 'ORDER' && notification.referenceId) {
      setOpen(false);
      navigate(`/orders/${notification.referenceId}`);
    }
  };

  return (
    <>
      {/* CSS animation cho popup */}
      <style>{`
        @keyframes notif-slide-in {
          from { opacity: 0; transform: translateY(-8px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .notif-panel {
          animation: notif-slide-in 0.18s cubic-bezier(0.22, 0.68, 0, 1.2) both;
          transform-origin: top right;
        }
      `}</style>

      <div ref={wrapperRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className="relative p-2 rounded-full hover:bg-gray-100 transition-colors"
          onClick={() => setOpen((v) => !v)}
          aria-label="Thông báo"
        >
          <Bell size={22} style={{ color: 'var(--color-text-primary)' }} />
          {unreadCount > 0 && (
            <span
              className="absolute flex items-center justify-center text-white font-bold"
              style={{
                top: 2,
                right: 2,
                minWidth: 18,
                height: 18,
                borderRadius: '50%',
                backgroundColor: 'var(--color-primary)',
                fontSize: '0.65rem',
                lineHeight: 1,
                padding: '0 4px',
              }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div
            className="notif-panel"
            style={{
              position: 'absolute',
              top: 'calc(100% + 10px)',
              right: 0,
              width: 360,
              maxWidth: 'calc(100vw - 32px)',
              background: 'var(--color-surface)',
              borderRadius: 'var(--radius-card)',
              boxShadow: 'var(--shadow-float)',
              border: '1px solid var(--color-border)',
              zIndex: 60,
              overflow: 'hidden',
            }}
          >
            <div className="flex items-center justify-between" style={{ padding: '12px 14px', borderBottom: '1px solid var(--color-border)' }}>
              <span className="font-bold" style={{ color: 'var(--color-text-primary)' }}>Thông báo</span>
              <button
                className="btn-icon"
                style={{ width: 30, height: 30 }}
                onClick={() => markAllRead.mutate()}
                aria-label="Đánh dấu tất cả đã đọc"
              >
                <CheckCheck size={15} />
              </button>
            </div>

            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: 18, color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Chưa có thông báo nào.</div>
              ) : notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleClickNotification(notification)}
                  style={{
                    width: '100%',
                    display: 'block',
                    textAlign: 'left',
                    padding: '12px 14px',
                    border: 0,
                    borderBottom: '1px solid var(--color-border)',
                    background: notification.isRead ? 'var(--color-surface)' : 'rgba(220, 38, 38, 0.05)',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                >
                  <div className="flex items-start gap-2">
                    {!notification.isRead && (
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary)', marginTop: 6, flexShrink: 0 }} />
                    )}
                    <div>
                      <div className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>{notification.title}</div>
                      <div className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)', lineHeight: 1.45 }}>{notification.message}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
