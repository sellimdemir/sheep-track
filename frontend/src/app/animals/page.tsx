'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Plus, Search, Battery, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import clsx from 'clsx';

export default function AnimalsPage() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listAnimals().then(data => { setAnimals(data); setLoading(false); }).catch(console.error);
  }, []);

  const filtered = animals.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return a.tagId.toLowerCase().includes(q)
      || (a.species || '').toLowerCase().includes(q)
      || (a.breed || '').toLowerCase().includes(q)
      || (a.rfidUid || '').toLowerCase().includes(q);
  });

  return (
    <div className="h-full overflow-y-auto bg-cream">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Hayvanlar</h1>
            <p className="text-sm text-ink-2 mt-1">Sürüdeki tüm hayvanların profili ve takip durumu</p>
          </div>
          <Link
            href="/animals/new"
            className="flex items-center gap-2 bg-ink-1 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-ink-2"
          >
            <Plus size={16} /> Yeni Hayvan (RFID)
          </Link>
        </div>

        <div className="bg-white border border-line rounded-lg overflow-hidden">
          <div className="p-4 border-b border-line">
            <div className="relative max-w-md">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Etiket, RFID, tür veya ırk ara…"
                className="w-full pl-9 pr-3 py-2 bg-cream border border-line rounded-md text-sm focus:outline-none focus:border-moss"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-ink-3">Yükleniyor…</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-cream border-b border-line">
                <tr className="text-xs uppercase tracking-wider text-ink-3">
                  <th className="text-left px-4 py-3 font-bold">Etiket</th>
                  <th className="text-left px-4 py-3 font-bold">Tür / Irk</th>
                  <th className="text-left px-4 py-3 font-bold">Cinsiyet</th>
                  <th className="text-left px-4 py-3 font-bold">RFID</th>
                  <th className="text-left px-4 py-3 font-bold">Durum</th>
                  <th className="text-left px-4 py-3 font-bold">Pil</th>
                  <th className="text-left px-4 py-3 font-bold">Son Görülme</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.id} className="border-b border-line last:border-0 hover:bg-cream">
                    <td className="px-4 py-3">
                      <Link href={`/animals/${a.id}`} className="font-mono font-semibold hover:underline">
                        {a.tagId}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{a.species === 'Keçi' ? '🐐' : '🐑'}</span>
                        <div>
                          <div className="text-xs font-medium">{a.species}</div>
                          <div className="text-[10px] text-ink-3">{a.breed}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{a.gender || '—'}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-ink-3">{a.rfidUid || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <StatusPill kind={a.insideGeofence ? 'inside' : 'outside'} />
                        {a.healthStatus !== 'healthy' && (
                          <StatusPill kind={a.healthStatus === 'sick' ? 'sick' : 'suspicious'} />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={clsx(
                        'flex items-center gap-1 text-xs font-mono font-semibold',
                        a.batteryLevel < 25 ? 'text-clay' : a.batteryLevel < 50 ? 'text-amber' : 'text-ink-2'
                      )}>
                        <Battery size={12} /> {a.batteryLevel}%
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-3">
                      {a.lastSeenAt ? formatDistanceToNow(new Date(a.lastSeenAt), { addSuffix: true, locale: tr }) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ kind }: { kind: 'inside' | 'outside' | 'sick' | 'suspicious' }) {
  const config = {
    inside: { label: 'Çit içinde', cls: 'bg-moss-soft text-moss' },
    outside: { label: 'Çit dışı', cls: 'bg-clay-soft text-clay' },
    sick: { label: 'Hasta', cls: 'bg-clay-soft text-clay' },
    suspicious: { label: 'Şüpheli', cls: 'bg-amber-soft text-amber' }
  }[kind];
  return <span className={clsx('px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider w-fit', config.cls)}>{config.label}</span>;
}
