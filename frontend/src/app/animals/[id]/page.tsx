'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useStore } from '@/store/useStore';
import { ArrowLeft, Edit3, Save, X, Trash2, Activity as ActivityIcon, MapPin, Heart, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import { formatDistanceToNow, format } from 'date-fns';
import { tr } from 'date-fns/locale';
import clsx from 'clsx';

export default function AnimalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pushToast = useStore(s => s.pushToast);
  const [animal, setAnimal] = useState<any>(null);
  const [imuData, setImuData] = useState<any[]>([]);
  const [locationHistory, setLocationHistory] = useState<any[]>([]);
  const [tab, setTab] = useState<'overview' | 'imu' | 'locations' | 'health'>('overview');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [healthForm, setHealthForm] = useState({ recordType: 'vaccination', title: '', description: '', vetName: '', medication: '', cost: '', nextDueDate: '' });

  // Veri yükleme
  useEffect(() => {
    if (!params.id) return;
    api.getAnimal(params.id).then(a => {
      setAnimal(a);
      setEditForm({
        species: a.species, breed: a.breed, gender: a.gender,
        birthDate: a.birthDate ? a.birthDate.substring(0, 10) : '',
        weightKg: a.weightKg ?? '', color: a.color ?? '', notes: a.notes ?? ''
      });
    }).catch(console.error);
    api.getImuHistory(params.id, false).then(setImuData).catch(console.error);
    api.getLocationHistory(params.id, 100).then(setLocationHistory).catch(console.error);
  }, [params.id]);

  // Anlık IMU güncellemesi için WebSocket dinle
  useEffect(() => {
    if (!params.id) return;
    const interval = setInterval(() => {
      api.getImuHistory(params.id, false).then(setImuData).catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [params.id]);

  const handleSave = async () => {
    try {
      const updated = await api.updateAnimal(params.id, {
        ...editForm,
        weightKg: editForm.weightKg ? parseFloat(editForm.weightKg) : null
      });
      setAnimal(updated);
      setEditing(false);
      pushToast('info', 'Güncellendi', 'Hayvan bilgileri kaydedildi');
    } catch (err: any) {
      pushToast('warning', 'Hata', err.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`${animal.tagId} kaydını silmek istediğinize emin misiniz?`)) return;
    try {
      await api.deleteAnimal(params.id);
      pushToast('info', 'Silindi', '');
      router.push('/animals');
    } catch (err: any) {
      pushToast('warning', 'Hata', err.message);
    }
  };

  const handleAddHealth = async () => {
    if (!healthForm.title.trim()) {
      pushToast('warning', 'Eksik', 'Başlık zorunlu');
      return;
    }
    try {
      await api.addHealthRecord(params.id, {
        ...healthForm,
        cost: healthForm.cost ? parseFloat(healthForm.cost) : undefined,
        nextDueDate: healthForm.nextDueDate || undefined
      });
      pushToast('info', 'Sağlık kaydı eklendi', '');
      setShowHealthForm(false);
      setHealthForm({ recordType: 'vaccination', title: '', description: '', vetName: '', medication: '', cost: '', nextDueDate: '' });
      const fresh = await api.getAnimal(params.id);
      setAnimal(fresh);
    } catch (err: any) {
      pushToast('warning', 'Hata', err.message);
    }
  };

  if (!animal) return <div className="p-10 text-center text-ink-3">Yükleniyor…</div>;

  const recentImu = imuData.slice(0, 50).reverse();
  const anomalyCount = imuData.filter((r: any) => r.isAnomaly).length;

  return (
    <div className="h-full overflow-y-auto bg-cream">
      <div className="max-w-5xl mx-auto p-6">
        <Link href="/animals" className="text-sm text-moss hover:underline flex items-center gap-1 mb-4">
          <ArrowLeft size={14} /> Hayvan listesi
        </Link>

        {/* Başlık kartı */}
        <div className="bg-white border border-line rounded-lg p-6 mb-4">
          <div className="flex items-start gap-4">
            <div className="text-5xl">{animal.species === 'Keçi' ? '🐐' : '🐑'}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl font-semibold">{animal.tagId}</h1>
                <span className={clsx(
                  'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
                  animal.healthStatus === 'healthy' ? 'bg-moss-soft text-moss' :
                  animal.healthStatus === 'suspicious' ? 'bg-amber-soft text-amber' : 'bg-clay-soft text-clay'
                )}>
                  {animal.healthStatus === 'healthy' ? 'Sağlıklı' : animal.healthStatus === 'suspicious' ? 'Şüpheli' : 'Hasta'}
                </span>
              </div>
              <div className="text-sm text-ink-2 mt-1">
                {animal.species} · {animal.breed} · {animal.gender} · {animal.weightKg ? `${animal.weightKg} kg` : ''}
              </div>
              <div className="text-xs text-ink-3 mt-2 font-mono">RFID: {animal.rfidUid || '—'} · Cihaz: {animal.deviceId || '—'}</div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(!editing)}
                className="px-3 py-1.5 border border-line rounded-md text-sm font-semibold flex items-center gap-1.5"
              >
                {editing ? <><X size={14} /> İptal</> : <><Edit3 size={14} /> Düzenle</>}
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 border border-clay/30 text-clay rounded-md text-sm font-semibold flex items-center gap-1.5 hover:bg-clay-soft"
              >
                <Trash2 size={14} /> Sil
              </button>
            </div>
          </div>
        </div>

        {/* Tab nav */}
        <div className="flex gap-1 mb-4 bg-white border border-line rounded-lg p-1 w-fit">
          <TabBtn active={tab === 'overview'} onClick={() => setTab('overview')}>Genel</TabBtn>
          <TabBtn active={tab === 'imu'} onClick={() => setTab('imu')}>
            <ActivityIcon size={14} className="inline mr-1" /> IMU / Hareket
            {anomalyCount > 0 && <span className="ml-1 bg-clay text-white text-[9px] px-1.5 rounded-full">{anomalyCount}</span>}
          </TabBtn>
          <TabBtn active={tab === 'locations'} onClick={() => setTab('locations')}>
            <MapPin size={14} className="inline mr-1" /> Konum Geçmişi
          </TabBtn>
          <TabBtn active={tab === 'health'} onClick={() => setTab('health')}>
            <Heart size={14} className="inline mr-1" /> Sağlık ({animal.healthRecords?.length || 0})
          </TabBtn>
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border border-line rounded-lg p-5">
              <h3 className="font-display text-lg font-semibold mb-3">Profil</h3>
              {editing ? (
                <div className="space-y-3">
                  <EditField label="Tür"           value={editForm.species}   onChange={v => setEditForm({...editForm, species: v})} />
                  <EditField label="Irk"           value={editForm.breed}     onChange={v => setEditForm({...editForm, breed: v})} />
                  <EditField label="Cinsiyet"      value={editForm.gender}    onChange={v => setEditForm({...editForm, gender: v})} />
                  <EditField label="Doğum Tarihi"  value={editForm.birthDate} onChange={v => setEditForm({...editForm, birthDate: v})} type="date" />
                  <EditField label="Ağırlık (kg)"  value={editForm.weightKg}  onChange={v => setEditForm({...editForm, weightKg: v})} type="number" />
                  <EditField label="Renk"          value={editForm.color}     onChange={v => setEditForm({...editForm, color: v})} />
                  <EditField label="Notlar"        value={editForm.notes}     onChange={v => setEditForm({...editForm, notes: v})} multiline />
                  <button onClick={handleSave} className="w-full bg-ink-1 text-white py-2 rounded-md text-sm font-semibold flex items-center justify-center gap-2">
                    <Save size={14} /> Kaydet
                  </button>
                </div>
              ) : (
                <dl className="space-y-2 text-sm">
                  <Detail label="Tür" value={animal.species} />
                  <Detail label="Irk" value={animal.breed} />
                  <Detail label="Cinsiyet" value={animal.gender} />
                  <Detail label="Doğum Tarihi" value={animal.birthDate ? format(new Date(animal.birthDate), 'd MMMM yyyy', { locale: tr }) : null} />
                  <Detail label="Yaş" value={animal.birthDate ? `${Math.floor((Date.now() - new Date(animal.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))} yaş` : null} />
                  <Detail label="Ağırlık" value={animal.weightKg ? `${animal.weightKg} kg` : null} />
                  <Detail label="Kürk Rengi" value={animal.color} />
                  <Detail label="Notlar" value={animal.notes} />
                </dl>
              )}
            </div>

            <div className="bg-white border border-line rounded-lg p-5">
              <h3 className="font-display text-lg font-semibold mb-3">Cihaz Durumu</h3>
              <dl className="space-y-2 text-sm">
                <Detail label="Pil" value={`%${animal.batteryLevel}`} />
                <Detail label="Sanal Çit" value={animal.insideGeofence ? 'İçeride' : 'DIŞARIDA!'} valueClass={animal.insideGeofence ? 'text-moss' : 'text-clay'} />
                <Detail label="Sağlık Durumu" value={animal.healthStatus} valueClass={animal.healthStatus === 'sick' ? 'text-clay' : animal.healthStatus === 'suspicious' ? 'text-amber' : 'text-moss'} />
                <Detail label="Son Konum" value={animal.lastLat ? `${animal.lastLat.toFixed(6)}, ${animal.lastLng.toFixed(6)}` : null} valueClass="font-mono text-xs" />
                <Detail label="Son Görülme" value={animal.lastSeenAt ? formatDistanceToNow(new Date(animal.lastSeenAt), { addSuffix: true, locale: tr }) : null} />
                <Detail label="Toplam Konum Kaydı" value={animal._count?.locationHistory} />
                <Detail label="Toplam IMU Kaydı" value={animal._count?.imuReadings} />
                <Detail label="Toplam Uyarı" value={animal._count?.alerts} />
              </dl>
            </div>
          </div>
        )}

        {tab === 'imu' && (
          <div className="bg-white border border-line rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-semibold">6 Eksen IMU Sensör Verisi</h3>
                <p className="text-xs text-ink-3">Anomali tespiti ve aktivite sınıflandırması</p>
              </div>
              {anomalyCount > 0 && (
                <div className="flex items-center gap-2 bg-clay-soft text-clay px-3 py-1.5 rounded-md text-sm font-semibold">
                  <AlertCircle size={14} /> {anomalyCount} anomali
                </div>
              )}
            </div>

            {recentImu.length === 0 ? (
              <div className="p-12 text-center text-ink-3">Henüz IMU verisi yok</div>
            ) : (
              <>
                <div className="h-72 mb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={recentImu}>
                      <XAxis dataKey="recordedAt" tickFormatter={t => format(new Date(t), 'HH:mm:ss')} tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        labelFormatter={t => format(new Date(t), 'HH:mm:ss')}
                        formatter={(v: any) => typeof v === 'number' ? v.toFixed(2) : v}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <ReferenceLine y={9.8} stroke="#16a34a" strokeDasharray="3 3" label={{ value: 'g', fontSize: 10 }} />
                      <ReferenceLine y={25} stroke="#c8102e" strokeDasharray="3 3" label={{ value: 'Düşme eşiği', fontSize: 10 }} />
                      <Line type="monotone" dataKey="accelMag" name="İvme |a|" stroke="#4a6b3a" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="gyroMag" name="Gyro |g|" stroke="#c98a1f" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <h4 className="font-semibold text-sm mb-2">Son Hareket Kayıtları</h4>
                <div className="border border-line rounded-md overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-cream">
                      <tr className="text-ink-3 uppercase">
                        <th className="text-left px-3 py-2">Zaman</th>
                        <th className="text-left px-3 py-2">Aktivite</th>
                        <th className="text-right px-3 py-2">|İvme|</th>
                        <th className="text-right px-3 py-2">|Gyro|</th>
                        <th className="text-center px-3 py-2">Durum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {imuData.slice(0, 15).map((r: any) => (
                        <tr key={r.id} className="border-t border-line">
                          <td className="px-3 py-1.5 font-mono">{format(new Date(r.recordedAt), 'HH:mm:ss')}</td>
                          <td className="px-3 py-1.5">{r.activity}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{r.accelMag.toFixed(1)}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{r.gyroMag.toFixed(0)}</td>
                          <td className="px-3 py-1.5 text-center">
                            {r.isAnomaly ? (
                              <span className="bg-clay text-white px-1.5 rounded text-[10px] font-bold">ANOMALI</span>
                            ) : (
                              <span className="text-moss">✓</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'locations' && (
          <div className="bg-white border border-line rounded-lg p-5">
            <h3 className="font-display text-lg font-semibold mb-3">Konum Geçmişi (Son 100 kayıt)</h3>
            {locationHistory.length === 0 ? (
              <div className="p-12 text-center text-ink-3">Henüz konum kaydı yok</div>
            ) : (
              <div className="border border-line rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-cream">
                    <tr className="text-ink-3 uppercase">
                      <th className="text-left px-3 py-2">Zaman</th>
                      <th className="text-left px-3 py-2">Enlem</th>
                      <th className="text-left px-3 py-2">Boylam</th>
                      <th className="text-right px-3 py-2">Pil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locationHistory.map((r, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="px-3 py-1.5 font-mono">{format(new Date(r.recordedAt), 'd MMM HH:mm:ss', { locale: tr })}</td>
                        <td className="px-3 py-1.5 font-mono">{r.lat.toFixed(6)}</td>
                        <td className="px-3 py-1.5 font-mono">{r.lng.toFixed(6)}</td>
                        <td className="px-3 py-1.5 text-right font-mono">%{r.batteryLevel ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'health' && (
          <div className="bg-white border border-line rounded-lg p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-display text-lg font-semibold">Sağlık Kayıtları</h3>
              <button
                onClick={() => setShowHealthForm(!showHealthForm)}
                className="px-3 py-1.5 bg-ink-1 text-white rounded-md text-sm font-semibold"
              >
                {showHealthForm ? 'İptal' : '+ Yeni Kayıt'}
              </button>
            </div>

            {showHealthForm && (
              <div className="border border-line rounded-md p-4 mb-4 bg-cream/50 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <SelectInline label="Tür" value={healthForm.recordType} onChange={v => setHealthForm({...healthForm, recordType: v})}
                    options={[
                      { value: 'vaccination', label: 'Aşı' },
                      { value: 'treatment', label: 'Tedavi' },
                      { value: 'birth', label: 'Doğum' },
                      { value: 'disease', label: 'Hastalık' },
                      { value: 'checkup', label: 'Muayene' }
                    ]} />
                  <InputInline label="Başlık" value={healthForm.title} onChange={v => setHealthForm({...healthForm, title: v})} />
                  <InputInline label="Veteriner" value={healthForm.vetName} onChange={v => setHealthForm({...healthForm, vetName: v})} />
                  <InputInline label="İlaç" value={healthForm.medication} onChange={v => setHealthForm({...healthForm, medication: v})} />
                  <InputInline label="Maliyet (TL)" value={healthForm.cost} onChange={v => setHealthForm({...healthForm, cost: v})} type="number" />
                  <InputInline label="Sonraki Tarih" value={healthForm.nextDueDate} onChange={v => setHealthForm({...healthForm, nextDueDate: v})} type="date" />
                </div>
                <textarea
                  value={healthForm.description}
                  onChange={e => setHealthForm({...healthForm, description: e.target.value})}
                  placeholder="Açıklama"
                  rows={2}
                  className="w-full px-3 py-2 border border-line rounded-md text-sm"
                />
                <button onClick={handleAddHealth} className="bg-moss text-white px-4 py-1.5 rounded-md text-sm font-semibold">
                  Kaydı Ekle
                </button>
              </div>
            )}

            {(!animal.healthRecords || animal.healthRecords.length === 0) ? (
              <div className="p-12 text-center text-ink-3">Sağlık kaydı yok</div>
            ) : (
              <div className="space-y-2">
                {animal.healthRecords.map((r: any) => (
                  <div key={r.id} className="border border-line rounded-md p-3 hover:bg-cream/50">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={clsx(
                            'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase',
                            r.recordType === 'vaccination' && 'bg-moss-soft text-moss',
                            r.recordType === 'treatment' && 'bg-amber-soft text-amber',
                            r.recordType === 'disease' && 'bg-clay-soft text-clay',
                            r.recordType === 'birth' && 'bg-blue-100 text-blue-700',
                            r.recordType === 'checkup' && 'bg-cream text-ink-2'
                          )}>
                            {r.recordType === 'vaccination' ? 'Aşı' : r.recordType === 'treatment' ? 'Tedavi' :
                             r.recordType === 'disease' ? 'Hastalık' : r.recordType === 'birth' ? 'Doğum' : 'Muayene'}
                          </span>
                          <span className="font-semibold text-sm">{r.title}</span>
                        </div>
                        {r.description && <p className="text-xs text-ink-2 mt-1">{r.description}</p>}
                        <div className="text-[11px] text-ink-3 mt-1 flex gap-3">
                          {r.vetName && <span>👨‍⚕️ {r.vetName}</span>}
                          {r.medication && <span>💊 {r.medication}</span>}
                          {r.cost != null && <span>💰 {r.cost} TL</span>}
                          {r.nextDueDate && <span>📅 Sonraki: {format(new Date(r.nextDueDate), 'd MMM yyyy', { locale: tr })}</span>}
                        </div>
                      </div>
                      <div className="text-[11px] text-ink-3 font-mono whitespace-nowrap">
                        {format(new Date(r.recordedAt), 'd MMM yyyy', { locale: tr })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'px-3 py-1.5 rounded-md text-sm font-semibold transition-colors',
        active ? 'bg-ink-1 text-white' : 'text-ink-2 hover:bg-cream'
      )}
    >
      {children}
    </button>
  );
}

function Detail({ label, value, valueClass }: { label: string; value: any; valueClass?: string }) {
  return (
    <div className="flex justify-between gap-2 py-1 border-b border-line/50 last:border-0">
      <dt className="text-ink-3">{label}</dt>
      <dd className={clsx('font-medium text-right', valueClass)}>{value ?? '—'}</dd>
    </div>
  );
}

function EditField({ label, value, onChange, type = 'text', multiline }: any) {
  return (
    <div>
      <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-1">{label}</label>
      {multiline ? (
        <textarea value={value || ''} onChange={e => onChange(e.target.value)} rows={3}
          className="w-full px-3 py-2 border border-line rounded-md text-sm" />
      ) : (
        <input type={type} value={value || ''} onChange={e => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-line rounded-md text-sm" />
      )}
    </div>
  );
}

function InputInline({ label, value, onChange, type = 'text' }: any) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-ink-3 uppercase tracking-wider mb-0.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 border border-line rounded-md text-xs" />
    </div>
  );
}

function SelectInline({ label, value, onChange, options }: any) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-ink-3 uppercase tracking-wider mb-0.5">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 border border-line rounded-md text-xs bg-white">
        {options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
