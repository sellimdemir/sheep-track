'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useStore } from '@/store/useStore';
import { ArrowLeft, Scan } from 'lucide-react';

export default function NewAnimalPage() {
  const router = useRouter();
  const pushToast = useStore(s => s.pushToast);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    tagId: '',
    rfidUid: '',
    deviceId: '',
    species: 'Koyun',
    breed: '',
    gender: 'Dişi',
    birthDate: '',
    weightKg: '',
    color: '',
    notes: ''
  });

  const handleChange = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  // RFID okuma simülasyonu (gerçek donanım: NFC Web API veya cihazdan HTTP push)
  const handleScanRfid = async () => {
    pushToast('info', 'RFID Okuma', 'Tasmayı okuyucuya yaklaştırın…');
    // Simülasyon: rastgele bir RFID üret
    setTimeout(() => {
      const fakeRfid = '04' + Math.random().toString(16).substring(2, 10).toUpperCase();
      // Mevcut bir kayıt var mı kontrol et
      api.getAnimalByRfid(fakeRfid)
        .then(existing => {
          pushToast('warning', 'RFID kullanımda', `Bu RFID zaten ${existing.tagId} hayvanına atanmış`);
        })
        .catch(() => {
          setForm(f => ({ ...f, rfidUid: fakeRfid }));
          pushToast('info', 'RFID Okundu', `UID: ${fakeRfid}`);
        });
    }, 1200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.tagId.trim()) {
      pushToast('warning', 'Eksik bilgi', 'Etiket numarası zorunlu');
      return;
    }
    setLoading(true);
    try {
      const animal = await api.createAnimal({
        ...form,
        weightKg: form.weightKg ? parseFloat(form.weightKg) : null,
        birthDate: form.birthDate || null
      });
      pushToast('info', 'Hayvan kaydedildi', `${animal.tagId} sürüye eklendi`);
      router.push(`/animals/${animal.id}`);
    } catch (err: any) {
      pushToast('warning', 'Kayıt başarısız', err.message);
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-cream">
      <div className="max-w-2xl mx-auto p-6">
        <Link href="/animals" className="text-sm text-moss hover:underline flex items-center gap-1 mb-4">
          <ArrowLeft size={14} /> Hayvan listesine dön
        </Link>

        <h1 className="font-display text-3xl font-semibold mb-1">Yeni Hayvan</h1>
        <p className="text-sm text-ink-2 mb-6">RFID etiketini okutarak veya manuel olarak yeni hayvan ekleyin</p>

        <form onSubmit={handleSubmit} className="bg-white border border-line rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Etiket No *" value={form.tagId} onChange={v => handleChange('tagId', v)} placeholder="TR-34-009" />
            <div>
              <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-1">RFID UID</label>
              <div className="flex gap-2">
                <input
                  value={form.rfidUid}
                  onChange={e => handleChange('rfidUid', e.target.value)}
                  placeholder="04A8B2C9D1"
                  className="flex-1 px-3 py-2 border border-line rounded-md text-sm font-mono focus:outline-none focus:border-moss"
                />
                <button
                  type="button"
                  onClick={handleScanRfid}
                  className="px-3 py-2 bg-moss-soft text-moss rounded-md text-sm font-semibold flex items-center gap-1.5 hover:bg-moss/20"
                >
                  <Scan size={14} /> Tara
                </button>
              </div>
            </div>
          </div>

          <Field label="Cihaz/Tasma ID" value={form.deviceId} onChange={v => handleChange('deviceId', v)} placeholder="ESP32-0009" />

          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label="Tür"
              value={form.species}
              onChange={v => handleChange('species', v)}
              options={['Koyun', 'Keçi']}
            />
            <Field label="Irk" value={form.breed} onChange={v => handleChange('breed', v)} placeholder="Akkaraman, Kıl Keçisi…" />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <SelectField
              label="Cinsiyet"
              value={form.gender}
              onChange={v => handleChange('gender', v)}
              options={['Dişi', 'Erkek']}
            />
            <Field
              label="Doğum Tarihi"
              value={form.birthDate}
              onChange={v => handleChange('birthDate', v)}
              type="date"
            />
            <Field
              label="Ağırlık (kg)"
              value={form.weightKg}
              onChange={v => handleChange('weightKg', v)}
              type="number"
              placeholder="50"
            />
          </div>

          <Field label="Kürk Rengi" value={form.color} onChange={v => handleChange('color', v)} placeholder="Beyaz, Siyah, Kahve…" />

          <div>
            <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-1">Notlar</label>
            <textarea
              value={form.notes}
              onChange={e => handleChange('notes', e.target.value)}
              rows={3}
              placeholder="Özel notlar, sağlık geçmişi vs."
              className="w-full px-3 py-2 border border-line rounded-md text-sm focus:outline-none focus:border-moss"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Link href="/animals" className="px-4 py-2 bg-cream border border-line rounded-md text-sm font-semibold">
              İptal
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-ink-1 text-white rounded-md text-sm font-semibold disabled:opacity-60"
            >
              {loading ? 'Kaydediliyor…' : 'Hayvanı Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }: any) {
  return (
    <div>
      <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-line rounded-md text-sm focus:outline-none focus:border-moss"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="block text-xs font-bold text-ink-2 uppercase tracking-wider mb-1">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-line rounded-md text-sm bg-white focus:outline-none focus:border-moss"
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
