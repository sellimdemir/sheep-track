'use client';
import { useState, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { Search, Battery } from 'lucide-react';
import clsx from 'clsx';

type Filter = 'all' | 'outside' | 'low-battery' | 'sick';

export default function Sidebar() {
  const animals = useStore(s => s.animals);
  const setSelected = useStore(s => s.setSelected);
  const selectedId = useStore(s => s.selectedAnimalId);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const arr = Array.from(animals.values());
    return arr.filter(a => {
      if (filter === 'outside' && a.insideGeofence) return false;
      if (filter === 'low-battery' && a.batteryLevel >= 25) return false;
      if (filter === 'sick' && a.healthStatus === 'healthy') return false;
      if (search) {
        const q = search.toLowerCase();
        if (!a.tagId.toLowerCase().includes(q) &&
            !(a.species || '').toLowerCase().includes(q) &&
            !(a.breed || '').toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => a.tagId.localeCompare(b.tagId));
  }, [animals, filter, search]);

  return (
    <aside className="w-80 bg-white border-r border-line flex flex-col">
      <div className="p-4 border-b border-line">
        <h2 className="font-display text-base font-semibold mb-3">Sürü ({animals.size})</h2>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Etiket, tür veya ırk ara…"
            className="w-full pl-9 pr-3 py-2 bg-cream border border-line rounded-md text-sm focus:outline-none focus:border-moss"
          />
        </div>
      </div>

      <div className="flex gap-1.5 px-4 py-2.5 border-b border-line">
        <FilterChip active={filter === 'all'} onClick={() => setFilter('all')}>Tümü</FilterChip>
        <FilterChip active={filter === 'outside'} onClick={() => setFilter('outside')}>Çit Dışı</FilterChip>
        <FilterChip active={filter === 'low-battery'} onClick={() => setFilter('low-battery')}>Düşük Pil</FilterChip>
        <FilterChip active={filter === 'sick'} onClick={() => setFilter('sick')}>Hasta</FilterChip>
      </div>

      <div className="flex-1 overflow-y-auto">
        {list.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-3">Eşleşen hayvan yok</div>
        ) : (
          list.map(a => {
            const outside = !a.insideGeofence;
            const lowBat = a.batteryLevel < 25;
            const sick = a.healthStatus === 'sick';
            const suspicious = a.healthStatus === 'suspicious';
            return (
              <div
                key={a.id}
                onClick={() => setSelected(a.id)}
                className={clsx(
                  'px-4 py-2.5 border-b border-line cursor-pointer transition-colors grid grid-cols-[auto_1fr_auto] gap-3 items-center',
                  selectedId === a.id ? 'bg-moss-soft' : 'hover:bg-cream'
                )}
              >
                <div className={clsx(
                  'w-9 h-9 rounded-full grid place-items-center text-lg border-2 transition-colors',
                  outside ? 'border-clay bg-clay/10' :
                  sick ? 'border-clay/60 bg-clay/5' :
                  suspicious ? 'border-amber bg-amber/10' :
                  lowBat ? 'border-amber bg-amber/5' :
                  'border-line bg-cream'
                )}>
                  {a.species === 'Keçi' ? '🐐' : '🐑'}
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold">{a.tagId}</div>
                  <div className="text-[11px] text-ink-3 flex gap-1.5 flex-wrap">
                    <span>{a.species}</span>
                    {outside && <span className="text-clay font-medium">• Çit dışı</span>}
                    {sick && <span className="text-clay font-medium">• Hasta</span>}
                    {suspicious && <span className="text-amber font-medium">• Şüpheli</span>}
                  </div>
                </div>
                <div className={clsx(
                  'text-xs font-mono font-semibold',
                  a.batteryLevel < 25 ? 'text-clay' :
                  a.batteryLevel < 50 ? 'text-amber' : 'text-ink-2'
                )}>
                  {a.batteryLevel}%
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors',
        active ? 'bg-ink-1 text-white border-ink-1' : 'bg-cream text-ink-2 border-line hover:border-ink-3'
      )}
    >
      {children}
    </button>
  );
}
