'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { MapPin, PawPrint, Activity, Shield } from 'lucide-react';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import clsx from 'clsx';

const items = [
  { href: '/', icon: MapPin, label: 'Harita' },
  { href: '/animals', icon: PawPrint, label: 'Hayvanlar' },
  { href: '/health', icon: Activity, label: 'Sağlık' },
  { href: '/geofences', icon: Shield, label: 'Sanal Çitler' }
];

export default function Navigation() {
  const pathname = usePathname();
  const stats = useStore(s => s.stats);
  const setStats = useStore(s => s.setStats);
  const connected = useStore(s => s.connected);

  useEffect(() => {
    const tick = async () => {
      try { setStats(await api.getStats()); } catch {}
    };
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [setStats]);

  return (
    <header className="bg-white border-b border-line px-5 py-3 flex items-center gap-6">
      <Link href="/" className="flex items-center gap-3 min-w-[200px]">
        <div className="w-10 h-10 bg-moss-soft rounded-lg grid place-items-center text-xl">🐑</div>
        <div>
          <div className="font-display font-semibold text-lg leading-tight">Sürü Takip</div>
          <div className="text-[10px] text-ink-3 uppercase tracking-wider font-medium">Akıllı Tasma · Pro</div>
        </div>
      </Link>

      <nav className="flex gap-1">
        {items.map(item => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-colors',
                active ? 'bg-ink-1 text-white' : 'text-ink-2 hover:bg-cream'
              )}
            >
              <Icon size={16} />
              {item.label}
              {item.label === 'Sağlık' && stats && (stats.sick_animals + stats.suspicious_health > 0) && (
                <span className="bg-clay text-white text-[10px] font-bold px-1.5 rounded-full">
                  {stats.sick_animals + stats.suspicious_health}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1 flex justify-end items-center gap-3">
        {stats && (
          <div className="flex gap-2 text-xs">
            <Stat label="Aktif"     value={stats.active_animals} />
            <Stat label="Çit Dışı"  value={stats.outside_fence}     accent="clay" />
            <Stat label="Uyarı"     value={stats.unread_alerts}     accent="amber" />
          </div>
        )}
        <div className={clsx(
          'flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border',
          connected ? 'bg-moss-soft text-moss border-moss/30' : 'bg-cream text-ink-3 border-line'
        )}>
          <span className={clsx('w-2 h-2 rounded-full', connected ? 'bg-moss' : 'bg-ink-4')}></span>
          {connected ? 'Canlı' : 'Bağlanıyor…'}
        </div>
      </div>
    </header>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: 'clay' | 'amber' }) {
  const colorClass = accent === 'clay' ? 'text-clay' : accent === 'amber' ? 'text-amber' : 'text-ink-1';
  return (
    <div className="bg-cream border border-line rounded-md px-3 py-1">
      <div className="text-[9px] text-ink-3 uppercase font-bold tracking-wider">{label}</div>
      <div className={clsx('font-display text-lg font-semibold leading-none', colorClass)}>{value}</div>
    </div>
  );
}
