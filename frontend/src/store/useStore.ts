// src/store/useStore.ts - Global state
import { create } from 'zustand';
import type { Animal, Geofence, Alert, Stats } from '@/lib/types';

interface ToastMsg {
  id: number;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
}

interface State {
  animals: Map<string, Animal>;
  geofences: Geofence[];
  alerts: Alert[];
  stats: Stats | null;
  selectedAnimalId: string | null;
  connected: boolean;
  toasts: ToastMsg[];

  setAnimals: (animals: Animal[]) => void;
  updateAnimalLocation: (data: Partial<Animal> & { animal_id: string }) => void;
  upsertAnimal: (a: Animal) => void;
  removeAnimal: (id: string) => void;

  setGeofences: (g: Geofence[]) => void;
  addGeofence: (g: Geofence) => void;
  removeGeofence: (id: string) => void;

  setAlerts: (a: Alert[]) => void;
  addAlert: (a: Alert) => void;
  markAlertRead: (id: number) => void;
  markAllRead: () => void;

  setStats: (s: Stats) => void;
  setSelected: (id: string | null) => void;
  setConnected: (v: boolean) => void;

  pushToast: (severity: ToastMsg['severity'], title: string, message: string) => void;
  removeToast: (id: number) => void;
}

let toastCounter = 0;

export const useStore = create<State>((set, get) => ({
  animals: new Map(),
  geofences: [],
  alerts: [],
  stats: null,
  selectedAnimalId: null,
  connected: false,
  toasts: [],

  setAnimals: (animals) => {
    const map = new Map<string, Animal>();
    animals.forEach(a => map.set(a.id, a));
    set({ animals: map });
  },
  updateAnimalLocation: (data) => {
    const map = new Map(get().animals);
    const existing = map.get(data.animal_id);
    if (existing) {
      map.set(data.animal_id, {
        ...existing,
        lastLat: data.lastLat ?? (data as any).lat ?? existing.lastLat,
        lastLng: data.lastLng ?? (data as any).lng ?? existing.lastLng,
        batteryLevel: (data as any).battery ?? existing.batteryLevel,
        insideGeofence: (data as any).inside_geofence ?? existing.insideGeofence,
        lastSeenAt: new Date().toISOString()
      });
      set({ animals: map });
    }
  },
  upsertAnimal: (a) => {
    const map = new Map(get().animals);
    map.set(a.id, a);
    set({ animals: map });
  },
  removeAnimal: (id) => {
    const map = new Map(get().animals);
    map.delete(id);
    set({ animals: map });
  },

  setGeofences: (g) => set({ geofences: g }),
  addGeofence: (g) => set(state => ({ geofences: [...state.geofences, g] })),
  removeGeofence: (id) => set(state => ({ geofences: state.geofences.filter(g => g.id !== id) })),

  setAlerts: (a) => set({ alerts: a }),
  addAlert: (a) => set(state => ({ alerts: [a, ...state.alerts].slice(0, 200) })),
  markAlertRead: (id) => set(state => ({
    alerts: state.alerts.map(a => a.id === id ? { ...a, isRead: true } : a)
  })),
  markAllRead: () => set(state => ({
    alerts: state.alerts.map(a => ({ ...a, isRead: true }))
  })),

  setStats: (s) => set({ stats: s }),
  setSelected: (id) => set({ selectedAnimalId: id }),
  setConnected: (v) => set({ connected: v }),

  pushToast: (severity, title, message) => {
    const id = ++toastCounter;
    set(state => ({ toasts: [...state.toasts, { id, severity, title, message }] }));
    setTimeout(() => {
      set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
    }, 6000);
  },
  removeToast: (id) => set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }))
}));
