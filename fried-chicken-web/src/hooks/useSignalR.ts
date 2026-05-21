import { useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import type { AppNotification } from '../types';

function getHubUrl() {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5107/api';
  return `${apiBase.replace(/\/api\/?$/, '')}/hubs/notifications`;
}

export function useSignalR(onNotification: (notification: AppNotification) => void) {
  const [connected, setConnected] = useState(false);
  const token = localStorage.getItem('fc_token');
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connection = useMemo(() => {
    if (!token) return null;

    return new signalR.HubConnectionBuilder()
      .withUrl(getHubUrl(), { accessTokenFactory: () => token })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.None) // Tắt log lỗi SignalR ra console
      .build();
  }, [token]);

  useEffect(() => {
    if (!connection) return;

    connection.on('notificationReceived', onNotification);
    connection.onreconnected(() => setConnected(true));
    connection.onreconnecting(() => setConnected(false));
    connection.onclose(() => setConnected(false));

    const startConnection = () => {
      connection
        .start()
        .then(() => setConnected(true))
        .catch(() => {
          setConnected(false);
          // Thử lại sau 30s nếu thất bại (VD: token hết hạn, server chưa lên)
          retryTimerRef.current = setTimeout(startConnection, 30_000);
        });
    };

    startConnection();

    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      connection.off('notificationReceived', onNotification);
      connection.stop();
    };
  }, [connection, onNotification]);

  return { connected };
}

