// src/lib/types.ts
export interface Animal {
  id: string;
  herdId: string;
  tagId: string;
  rfidUid: string | null;
  deviceId: string | null;
  species: string | null;
  breed: string | null;
  gender: string | null;
  birthDate: string | null;
  weightKg: number | null;
  color: string | null;
  notes: string | null;
  status: string;
  lastLat: number | null;
  lastLng: number | null;
  lastSeenAt: string | null;
  batteryLevel: number;
  insideGeofence: boolean;
  healthStatus: 'healthy' | 'suspicious' | 'sick';
  createdAt: string;
  updatedAt: string;
}

export interface Geofence {
  id: string;
  herdId: string;
  name: string;
  fenceType: 'polygon' | 'circle';
  geometry: [number, number][] | { center: [number, number]; radius_m: number };
  color: string;
  isActive: boolean;
  alertOnExit: boolean;
  alertOnEnter: boolean;
}

export interface Alert {
  id: number;
  animalId: string | null;
  geofenceId: string | null;
  alertType: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  lat: number | null;
  lng: number | null;
  isRead: boolean;
  isResolved: boolean;
  createdAt: string;
  animal?: { tagId: string; species: string | null };
}

export interface HealthRecord {
  id: string;
  animalId: string;
  recordType: 'vaccination' | 'treatment' | 'birth' | 'disease' | 'checkup';
  title: string;
  description: string | null;
  vetName: string | null;
  medication: string | null;
  cost: number | null;
  nextDueDate: string | null;
  recordedAt: string;
}

export interface ImuReading {
  id: string;
  animalId: string;
  accelMag: number;
  gyroMag: number;
  activity: string | null;
  isAnomaly: boolean;
  recordedAt: string;
}

export interface Stats {
  active_animals: number;
  outside_fence: number;
  unread_alerts: number;
  active_fences: number;
  suspicious_health: number;
  sick_animals: number;
}
