'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useStore } from '@/store/useStore';
import { Shield, Trash2, Edit3, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import clsx from 'clsx';

export default function GeofencesPage() {
  const [fences, setFences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const pushToast = useStore(s => s.pushToast);

  useEffect(() => {
    api.listGeofences().then(f => { setFences(f); setLoading(false); }).catch(console.error);
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Bu sanal çiti silmek istediğinize emin misiniz?')) return;
    try {
      await api.deleteGeofence(id);
      setFences(fences.filter(f => f.id !== id));
      pushToast('info', 'Çit silindi', '');
    } catch (err: any) {
      pushToast('warning', 'Hata', err.message);
    }
  };

  const handleToggle = async (fence: any) => {
    try {
      const updated = await api.updateGeofence(fence.id, { isActive: !fence.isActive });
      setFences(fences.map(f => f.id === fence.id ? updated : f));
    } catch (err: any) {
      pushToast('warning', 'Hata', err.message);
    }
  };

  if (loading) return <div className="p-10 text-center text-ink-3">Yükleniyor…</div>;

  return (
    <div className="h-full overflow-y-auto bg-cream">
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-semibold">Sanal Çitler</h1>
            <p className="text-sm text-ink-2 mt-1">Mera ve ağıl sınırları — hayvanlar çitten çıktığında otomatik uyarı</p>
          </div>
          <Link href="/" className="bg-ink-1 text-white px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2">
            <MapPin size={16} /> Haritada Yeni Çiz
          </Link>
        </div>

        {fences.length === 0 ? (
          <div className="bg-white border border-line rounded-lg p-12 text-center">
            <Shield size={40} className="mx-auto text-ink-3 mb-3" />
            <p className="text-ink-2 mb-3">Henüz sanal çit yok</p>
            <Link href="/" className="inline-block bg-ink-1 text-white px-4 py-2 rounded-md text-sm font-semibold">
              İlk çiti haritada çiz
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fences.map(f => (
              <div key={f.id} className="bg-white border border-line rounded-lg p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-md grid place-items-center"
                      style={{ background: `${f.color}20`, color: f.color }}
                    >
                      <Shield size={18} />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold">{f.name}</h3>
                      <div className="text-xs text-ink-3">
                        {f.fenceType === 'polygon' ? 'Çokgen' : 'Daire'} ·
                        Oluşturuldu: {format(new Date(f.createdAt), 'd MMM yyyy', { locale: tr })}
                      </div>
                    </div>
                  </div>
                  <span className={clsx(
                    'px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                    f.isActive ? 'bg-moss-soft text-moss' : 'bg-cream text-ink-3 border border-line'
                  )}>
                    {f.isActive ? 'Aktif' : 'Pasif'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] mb-3">
                  {f.alertOnExit && <span className="bg-clay-soft text-clay px-2 py-0.5 rounded">Çıkışta uyar</span>}
                  {f.alertOnEnter && <span className="bg-moss-soft text-moss px-2 py-0.5 rounded">Girişte uyar</span>}
                </div>

                <div className="flex gap-2 pt-2 border-t border-line">
                  <button
                    onClick={() => handleToggle(f)}
                    className="flex-1 px-3 py-1.5 border border-line rounded-md text-xs font-semibold hover:bg-cream"
                  >
                    {f.isActive ? 'Devre Dışı Bırak' : 'Etkinleştir'}
                  </button>
                  <button
                    onClick={() => handleDelete(f.id)}
                    className="px-3 py-1.5 border border-clay/30 text-clay rounded-md text-xs font-semibold hover:bg-clay-soft"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
