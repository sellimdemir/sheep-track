// lib/api.ts
import Constants from 'expo-constants';

// Genişletilebilir API URL
// - Android emulator: 10.0.2.2 (host loopback)
// - iOS simulator: localhost
// - Gerçek cihaz: bilgisayarının LAN IP'si (örn 192.168.1.x)
export const API_URL =
  (Constants.expoConfig?.extra?.apiUrl as string) ||
  'http://10.0.2.2:3001';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
  return res.json();
}

export const api = {
  listAnimals: () => request<any[]>('/api/animals'),
  liveLocations: () => request<any[]>('/api/animals/live-locations'),
  getAnimal: (id: string) => request<any>(`/api/animals/${id}`),
  updateAnimal: (id: string, data: any) =>
    request<any>(`/api/animals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  getImuHistory: (id: string) => request<any[]>(`/api/animals/${id}/imu-history`),

  listGeofences: () => request<any[]>('/api/geofences'),
  createGeofence: (data: any) =>
    request<any>('/api/geofences', { method: 'POST', body: JSON.stringify(data) }),

  listAlerts: () => request<any[]>('/api/alerts'),
  markAlertRead: (id: number) =>
    request<any>(`/api/alerts/${id}/read`, { method: 'PUT' }),

  getStats: () => request<any>('/api/health')
};
