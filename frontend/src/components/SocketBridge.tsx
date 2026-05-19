'use client';
// Tüm sayfalarda çalışan global WebSocket köprüsü
import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';
import { useStore } from '@/store/useStore';

export default function SocketBridge() {
  const setConnected = useStore(s => s.setConnected);
  const updateAnimalLocation = useStore(s => s.updateAnimalLocation);
  const addAlert = useStore(s => s.addAlert);
  const pushToast = useStore(s => s.pushToast);

  useEffect(() => {
    const socket = getSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('location:update', (data: any) => {
      updateAnimalLocation(data);
    });

    socket.on('alert:new', (alert: any) => {
      // server'dan camelCase ile gelir
      const normalized = {
        ...alert,
        isRead: alert.isRead ?? alert.is_read ?? false,
        animalId: alert.animalId ?? alert.animal_id,
        geofenceId: alert.geofenceId ?? alert.geofence_id,
        alertType: alert.alertType ?? alert.alert_type,
        createdAt: alert.createdAt ?? alert.created_at
      };
      addAlert(normalized);

      const severity = normalized.severity || 'warning';
      const titles: Record<string, string> = {
        critical: '🚨 Kritik Uyarı',
        warning: '⚠️ Uyarı',
        info: 'ℹ️ Bilgi'
      };
      pushToast(severity, titles[severity] || 'Uyarı', normalized.message);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(titles[severity] || 'Uyarı', { body: normalized.message, icon: '/favicon.ico' });
      }
    });

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('location:update');
      socket.off('alert:new');
    };
  }, [setConnected, updateAnimalLocation, addAlert, pushToast]);

  return null;
}
