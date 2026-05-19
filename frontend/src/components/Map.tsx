'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, OverlayView, Polygon, Circle, DrawingManager, InfoWindow } from '@react-google-maps/api';
import { useStore } from '@/store/useStore';
import { api } from '@/lib/api';
import type { Animal, Geofence } from '@/lib/types';
import clsx from 'clsx';
import { Battery, Calendar, MapPin as MapPinIcon } from 'lucide-react';

const LIBRARIES: ('drawing' | 'geometry')[] = ['drawing', 'geometry'];

const HOME_CENTER = { lat: 40.372100, lng: 39.833367 };

const mapStyles = [
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] }
];

interface PendingFence {
  type: 'polygon' | 'circle';
  coords?: [number, number][];
  center?: [number, number];
  radius?: number;
  overlay: google.maps.Polygon | google.maps.Circle;
}

export default function Map() {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: LIBRARIES
  });

  const mapRef = useRef<google.maps.Map | null>(null);
  const [pending, setPending] = useState<PendingFence | null>(null);
  const [fenceName, setFenceName] = useState('');
  const [fenceColor, setFenceColor] = useState('#C8102E');
  const [alertExit, setAlertExit] = useState(true);
  const [alertEnter, setAlertEnter] = useState(false);
  const [infoAnimalId, setInfoAnimalId] = useState<string | null>(null);

  const animals = useStore(s => s.animals);
  const geofences = useStore(s => s.geofences);
  const selectedAnimalId = useStore(s => s.selectedAnimalId);
  const setSelected = useStore(s => s.setSelected);
  const setGeofences = useStore(s => s.setGeofences);
  const setAnimals = useStore(s => s.setAnimals);
  const addGeofence = useStore(s => s.addGeofence);
  const removeGeofence = useStore(s => s.removeGeofence);
  const pushToast = useStore(s => s.pushToast);

  // İlk veri yükleme
  useEffect(() => {
    api.liveLocations().then(setAnimals).catch(console.error);
    api.listGeofences().then(setGeofences).catch(console.error);
  }, [setAnimals, setGeofences]);

  // Seçilen hayvana zoom
  useEffect(() => {
    if (selectedAnimalId && mapRef.current) {
      const a = animals.get(selectedAnimalId);
      if (a && a.lastLat && a.lastLng) {
        mapRef.current.panTo({ lat: a.lastLat, lng: a.lastLng });
        mapRef.current.setZoom(18);
        setInfoAnimalId(selectedAnimalId);
      }
    }
  }, [selectedAnimalId, animals]);

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  // Çizim tamamlandığında
  const onPolygonComplete = (polygon: google.maps.Polygon) => {
    const path = polygon.getPath().getArray().map(p => [p.lng(), p.lat()] as [number, number]);
    path.push(path[0]); // kapat
    setPending({ type: 'polygon', coords: path, overlay: polygon });
  };

  const onCircleComplete = (circle: google.maps.Circle) => {
    const c = circle.getCenter()!;
    setPending({
      type: 'circle',
      center: [c.lng(), c.lat()],
      radius: circle.getRadius(),
      overlay: circle
    });
  };

  const saveFence = async () => {
    if (!pending || !fenceName.trim()) {
      pushToast('warning', 'Eksik bilgi', 'Çit adı zorunlu');
      return;
    }
    try {
      const geometry = pending.type === 'polygon'
        ? pending.coords
        : { center: pending.center!, radius_m: pending.radius! };

      const newFence = await api.createGeofence({
        name: fenceName.trim(),
        fenceType: pending.type,
        geometry,
        color: fenceColor,
        alertOnExit: alertExit,
        alertOnEnter: alertEnter
      });

      addGeofence(newFence);
      pushToast('info', 'Sanal çit oluşturuldu', `"${fenceName}" aktif.`);
      pending.overlay.setMap(null);
      setPending(null);
      setFenceName('');
    } catch (err: any) {
      pushToast('warning', 'Kayıt başarısız', err.message);
    }
  };

  const cancelFence = () => {
    pending?.overlay.setMap(null);
    setPending(null);
    setFenceName('');
  };

  const deleteFence = async (id: string) => {
    if (!confirm('Bu sanal çiti silmek istediğinizden emin misiniz?')) return;
    try {
      await api.deleteGeofence(id);
      removeGeofence(id);
      pushToast('info', 'Çit silindi', '');
    } catch (err: any) {
      pushToast('warning', 'Silme başarısız', err.message);
    }
  };

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="h-full grid place-items-center bg-cream p-8">
        <div className="text-center max-w-md">
          <h3 className="font-display text-xl mb-2">Google Maps API Key gerekli</h3>
          <p className="text-sm text-ink-2 mb-4">
            <code className="bg-white px-2 py-1 rounded">frontend/.env.local</code> dosyası oluştur ve
            <code className="bg-white px-2 py-1 rounded ml-1">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...</code> ekle.
          </p>
          <p className="text-xs text-ink-3">README.md içinde API key alma talimatları var.</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return <div className="h-full grid place-items-center text-ink-3">Harita yükleniyor…</div>;
  }

  const animalList = Array.from(animals.values()).filter(a => a.lastLat && a.lastLng);
  const selectedAnimal = infoAnimalId ? animals.get(infoAnimalId) : null;

  return (
    <div className="relative h-full w-full">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={HOME_CENTER}
        zoom={16}
        onLoad={onMapLoad}
        options={{
          styles: mapStyles,
          streetViewControl: false,
          fullscreenControl: false,
          mapTypeControl: true,
          mapTypeId: 'hybrid'
        }}
      >
        {/* Drawing Manager */}
        <DrawingManager
          onPolygonComplete={onPolygonComplete}
          onCircleComplete={onCircleComplete}
          options={{
            drawingControl: !pending,
            drawingControlOptions: {
              position: google.maps.ControlPosition.TOP_CENTER,
              drawingModes: ['polygon', 'circle', 'rectangle'] as any
            },
            polygonOptions: { fillColor: fenceColor, fillOpacity: 0.2, strokeWeight: 2, strokeColor: fenceColor, editable: true },
            circleOptions: { fillColor: fenceColor, fillOpacity: 0.2, strokeWeight: 2, strokeColor: fenceColor, editable: true },
            rectangleOptions: { fillColor: fenceColor, fillOpacity: 0.2, strokeWeight: 2, strokeColor: fenceColor, editable: true }
          }}
        />

        {/* Mevcut sanal çitler */}
        {geofences.map(fence => {
          if (fence.fenceType === 'polygon') {
            const paths = (fence.geometry as [number, number][]).map(([lng, lat]) => ({ lat, lng }));
            return (
              <Polygon
                key={fence.id}
                paths={paths}
                options={{
                  fillColor: fence.color, fillOpacity: 0.12,
                  strokeColor: fence.color, strokeWeight: 2,
                  clickable: true
                }}
                onClick={() => deleteFence(fence.id)}
              />
            );
          }
          const geom = fence.geometry as { center: [number, number]; radius_m: number };
          return (
            <Circle
              key={fence.id}
              center={{ lat: geom.center[1], lng: geom.center[0] }}
              radius={geom.radius_m}
              options={{
                fillColor: fence.color, fillOpacity: 0.12,
                strokeColor: fence.color, strokeWeight: 2,
                clickable: true
              }}
              onClick={() => deleteFence(fence.id)}
            />
          );
        })}

        {/* Hayvan marker'ları (custom HTML overlay) */}
        {animalList.map(a => (
          <OverlayView
            key={a.id}
            position={{ lat: a.lastLat!, lng: a.lastLng! }}
            mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            getPixelPositionOffset={(w, h) => ({ x: -w / 2, y: -h / 2 })}
          >
            <div
              onClick={() => { setSelected(a.id); setInfoAnimalId(a.id); }}
              className={clsx(
                'animal-pin',
                !a.insideGeofence && 'outside',
                a.batteryLevel < 25 && 'low-battery',
                a.healthStatus === 'sick' && 'sick',
                a.healthStatus === 'suspicious' && 'suspicious'
              )}
            >
              {a.species === 'Keçi' ? '🐐' : '🐑'}
            </div>
          </OverlayView>
        ))}

        {/* Info window */}
        {selectedAnimal && selectedAnimal.lastLat && selectedAnimal.lastLng && (
          <InfoWindow
            position={{ lat: selectedAnimal.lastLat, lng: selectedAnimal.lastLng }}
            onCloseClick={() => setInfoAnimalId(null)}
            options={{ pixelOffset: new google.maps.Size(0, -20) }}
          >
            <div className="p-1 min-w-[200px]">
              <div className="font-mono font-bold text-sm">{selectedAnimal.tagId}</div>
              <div className="text-xs text-gray-600">{selectedAnimal.species} · {selectedAnimal.breed}</div>
              <div className="flex items-center gap-2 mt-2 text-xs">
                <Battery size={12} /> %{selectedAnimal.batteryLevel}
                <span className={clsx(
                  'px-1.5 py-0.5 rounded text-[10px] font-semibold',
                  selectedAnimal.insideGeofence ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                )}>
                  {selectedAnimal.insideGeofence ? 'Çit içinde' : 'Çit dışında'}
                </span>
              </div>
              <a
                href={`/animals/${selectedAnimal.id}`}
                className="mt-2 inline-block text-xs text-moss font-semibold hover:underline"
              >
                Profili Aç →
              </a>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {/* Çit kayıt modalı */}
      {pending && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm grid place-items-center z-50">
          <div className="bg-white rounded-lg p-6 w-[380px] shadow-2xl">
            <h3 className="font-display text-xl font-semibold mb-4">Yeni Sanal Çit</h3>
            <label className="block text-xs font-medium text-ink-2 mb-3">
              Ad
              <input
                value={fenceName}
                onChange={e => setFenceName(e.target.value)}
                placeholder="Örn: Doğu Mera"
                className="block w-full mt-1 px-3 py-2 border border-line rounded-md text-sm focus:outline-none focus:border-moss"
                autoFocus
              />
            </label>
            <label className="block text-xs font-medium text-ink-2 mb-3">
              Renk
              <input
                type="color"
                value={fenceColor}
                onChange={e => setFenceColor(e.target.value)}
                className="block w-full mt-1 h-10 rounded-md border border-line"
              />
            </label>
            <label className="flex items-center gap-2 text-sm mb-2">
              <input type="checkbox" checked={alertExit} onChange={e => setAlertExit(e.target.checked)} />
              Hayvan çıkınca uyar
            </label>
            <label className="flex items-center gap-2 text-sm mb-4">
              <input type="checkbox" checked={alertEnter} onChange={e => setAlertEnter(e.target.checked)} />
              Hayvan girince uyar
            </label>
            <div className="flex gap-2 justify-end">
              <button onClick={cancelFence} className="px-4 py-2 rounded-md bg-cream border border-line text-sm">
                İptal
              </button>
              <button onClick={saveFence} className="px-4 py-2 rounded-md bg-ink-1 text-white text-sm font-semibold">
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yardım kutusu */}
      <div className="absolute bottom-4 left-4 max-w-md bg-white/95 backdrop-blur border border-line rounded-lg px-4 py-2.5 text-xs text-ink-2 shadow">
        💡 Üstteki çizim araçlarıyla yeni sanal çit oluştur. Mevcut bir çite tıklarsan silebilirsin.
      </div>
    </div>
  );
}
