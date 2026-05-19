// src/lib/api.ts - HTTP client
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const error = await res.text();
    throw new Error(`${res.status}: ${error}`);
  }
  return res.json();
}

export const api = {
  // Animals
  listAnimals: (query?: { search?: string; status?: string }) => {
    const params = new URLSearchParams(query as any).toString();
    return request<any[]>(`/api/animals${params ? '?' + params : ''}`);
  },
  liveLocations: () => request<any[]>('/api/animals/live-locations'),
  getAnimal: (id: string) => request<any>(`/api/animals/${id}`),
  getAnimalByRfid: (rfid: string) => request<any>(`/api/animals/by-rfid/${rfid}`),
  createAnimal: (data: any) => request<any>('/api/animals', { method: 'POST', body: JSON.stringify(data) }),
  updateAnimal: (id: string, data: any) => request<any>(`/api/animals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAnimal: (id: string) => request<any>(`/api/animals/${id}`, { method: 'DELETE' }),
  getLocationHistory: (id: string, limit = 200) => request<any[]>(`/api/animals/${id}/location-history?limit=${limit}`),
  getImuHistory: (id: string, onlyAnomaly = false) => request<any[]>(`/api/animals/${id}/imu-history?onlyAnomaly=${onlyAnomaly}`),
  addHealthRecord: (id: string, data: any) => request<any>(`/api/animals/${id}/health`, { method: 'POST', body: JSON.stringify(data) }),

  // Geofences
  listGeofences: () => request<any[]>('/api/geofences'),
  createGeofence: (data: any) => request<any>('/api/geofences', { method: 'POST', body: JSON.stringify(data) }),
  updateGeofence: (id: string, data: any) => request<any>(`/api/geofences/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteGeofence: (id: string) => request<any>(`/api/geofences/${id}`, { method: 'DELETE' }),

  // Alerts
  listAlerts: (query?: { is_read?: string; type?: string }) => {
    const params = new URLSearchParams(query as any).toString();
    return request<any[]>(`/api/alerts${params ? '?' + params : ''}`);
  },
  markAlertRead: (id: number) => request<any>(`/api/alerts/${id}/read`, { method: 'PUT' }),
  markAllAlertsRead: () => request<any>('/api/alerts/read-all', { method: 'PUT' }),

  // Health
  getStats: () => request<any>('/api/health')
};
