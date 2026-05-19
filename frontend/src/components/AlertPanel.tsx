'use client';
import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { api } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import clsx from 'clsx';
import { AlertTriangle, Activity, Info, Battery } from 'lucide-react';

export default function AlertPanel() {
  const alerts = useStore(s => s.alerts);
  const setAlerts = useStore(s => s.setAlerts);
  const markAlertRead = useStore(s => s.markAlertRead);
  const markAllRead = useStore(s => s.markAllRead);
  const setSelected = useStore(s => s.setSelected);

  useEffect(() => {
    api.listAlerts({ is_read: 'false' }).then(setAlerts).catch(console.error);
  }, [setAlerts]);

  const handleClick = async (id: number, animalId: string | null) => {
    try { await api.markAlertRead(id); markAlertRead(id); } catch {}
    if (animalId) setSelected(animalId);
  };

  const handleAllRead = async () => {
    try { await api.markAllAlertsRead(); markAllRead(); } catch {}
  };

  return (
    <aside className="w-80 bg-white border-l border-line flex flex-col">
      <div className="p-4 border-b border-line flex justify-between items-center">
        <h2 className="font-display text-base font-semibold">Bildirimler</h2>
        <button onClick={handleAllRead} className="text-xs text-moss hover:underline font-semibold">
          Tümünü oku
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {alerts.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-3">
            <div className="text-3xl mb-2">🌿</div>
            Henüz uyarı yok.<br />Sürün güvende.
          </div>
        ) : (
          alerts.map(alert => {
            const Icon = alert.alertType.includes('geofence') ? AlertTriangle :
                         alert.alertType.includes('battery') ? Battery :
                         alert.alertType.includes('motion') || alert.alertType.includes('fall') ? Activity :
                         Info;
            const time = alert.createdAt ? formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true, locale: tr }) : '';

            return (
              <div
                key={alert.id}
                onClick={() => handleClick(alert.id, alert.animalId)}
                className={clsx(
                  'px-4 py-3 border-b border-line cursor-pointer transition-colors flex gap-3',
                  !alert.isRead ? 'bg-clay-soft hover:bg-clay-soft/80' : 'hover:bg-cream'
                )}
              >
                <div className={clsx(
                  'w-7 h-7 rounded-full grid place-items-center flex-shrink-0 text-white',
                  alert.severity === 'critical' && 'bg-clay',
                  alert.severity === 'warning' && 'bg-amber',
                  alert.severity === 'info' && 'bg-moss'
                )}>
                  <Icon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs leading-snug">{alert.message}</div>
                  <div className="text-[10px] text-ink-3 mt-1 font-mono">{time}</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
