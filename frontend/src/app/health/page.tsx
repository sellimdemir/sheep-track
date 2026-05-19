'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Heart, AlertCircle, Activity, TrendingDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import clsx from 'clsx';

export default function HealthPage() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.listAnimals(),
      api.listAlerts({ type: 'abnormal_motion' }),
      api.listAlerts({ type: 'fall_detected' })
    ]).then(([a, m1, m2]) => {
      setAnimals(a);
      setAlerts([...m1, ...m2].sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()));
      setLoading(false);
    });
  }, []);

  const sick = animals.filter(a => a.healthStatus === 'sick');
  const suspicious = animals.filter(a => a.healthStatus === 'suspicious');
  const healthy = animals.filter(a => a.healthStatus === 'healthy');

  if (loading) return <div className="p-10 text-center text-ink-3">Yükleniyor…</div>;

  return (
    <div className="h-full overflow-y-auto bg-cream">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold">Sağlık Paneli</h1>
          <p className="text-sm text-ink-2 mt-1">IMU sensör verilerinden tespit edilen anomaliler ve sağlık durumu</p>
        </div>

        {/* Özet kartları */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <SummaryCard label="Sağlıklı" value={healthy.length} color="moss" />
          <SummaryCard label="Şüpheli" value={suspicious.length} color="amber" icon={<TrendingDown size={20} />} />
          <SummaryCard label="Hasta" value={sick.length} color="clay" icon={<Heart size={20} />} />
          <SummaryCard label="Anomali Uyarısı" value={alerts.filter(a => !a.isRead).length} color="clay" icon={<AlertCircle size={20} />} />
        </div>

        {(sick.length > 0 || suspicious.length > 0) && (
          <div className="bg-white border border-line rounded-lg p-5 mb-4">
            <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
              <Activity size={18} className="text-clay" />
              Dikkat Gereken Hayvanlar
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[...sick, ...suspicious].map(a => (
                <Link key={a.id} href={`/animals/${a.id}`}
                  className="border border-line rounded-md p-3 hover:bg-cream/50 flex items-center gap-3">
                  <div className="text-3xl">{a.species === 'Keçi' ? '🐐' : '🐑'}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-mono font-semibold text-sm">{a.tagId}</div>
                    <div className="text-xs text-ink-3">{a.species} · {a.breed}</div>
                  </div>
                  <span className={clsx(
                    'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap',
                    a.healthStatus === 'sick' ? 'bg-clay-soft text-clay' : 'bg-amber-soft text-amber'
                  )}>
                    {a.healthStatus === 'sick' ? 'Hasta' : 'Şüpheli'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white border border-line rounded-lg p-5">
          <h3 className="font-display text-lg font-semibold mb-3">Son IMU Anomali Uyarıları</h3>
          {alerts.length === 0 ? (
            <div className="p-10 text-center text-ink-3">Hiç anomali yok 🌿</div>
          ) : (
            <div className="space-y-2">
              {alerts.slice(0, 30).map(a => (
                <div key={a.id} className={clsx(
                  'border border-line rounded-md p-3 flex items-start gap-3',
                  !a.isRead && 'bg-clay-soft/30'
                )}>
                  <div className={clsx(
                    'w-8 h-8 rounded-full grid place-items-center flex-shrink-0 text-white',
                    a.severity === 'critical' ? 'bg-clay' : 'bg-amber'
                  )}>
                    {a.alertType === 'fall_detected' ? '🤕' : '⚡'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{a.message}</div>
                    <div className="text-[11px] text-ink-3 mt-1 flex gap-3">
                      <span>{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true, locale: tr })}</span>
                      {a.animal && (
                        <Link href={`/animals/${a.animalId}`} className="text-moss hover:underline">
                          {a.animal.tagId} profili →
                        </Link>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cream text-ink-2 whitespace-nowrap">
                    {a.alertType === 'fall_detected' ? 'DÜŞME' : 'ANOMALI'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color, icon }: { label: string; value: number; color: 'moss' | 'amber' | 'clay'; icon?: React.ReactNode }) {
  return (
    <div className="bg-white border border-line rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-wider font-bold text-ink-3">{label}</div>
          <div className={clsx(
            'font-display text-3xl font-semibold mt-1',
            color === 'moss' && 'text-moss',
            color === 'amber' && 'text-amber',
            color === 'clay' && 'text-clay'
          )}>{value}</div>
        </div>
        {icon && <div className={clsx(
          'p-2 rounded-md',
          color === 'moss' && 'bg-moss-soft text-moss',
          color === 'amber' && 'bg-amber-soft text-amber',
          color === 'clay' && 'bg-clay-soft text-clay'
        )}>{icon}</div>}
      </div>
    </div>
  );
}
