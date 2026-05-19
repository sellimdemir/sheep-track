// src/lib/geofence.ts - Sanal çit kontrolleri (PostGIS)
import { prisma } from '../db';

export interface GeofenceTransition {
  geofenceId: string;
  geofenceName: string;
  alertOnExit: boolean;
  alertOnEnter: boolean;
  isInside: boolean;
  transition: 'enter' | 'exit' | null;
}

/**
 * PostGIS ile bir noktanın aktif çitlerin hangilerinin içinde olduğunu hesaplar.
 * ST_Contains kullanır.
 */
export async function checkGeofences(
  lat: number,
  lng: number,
  herdId: string,
  prevInside: boolean
): Promise<{ anyInside: boolean; transitions: GeofenceTransition[] }> {
  // Aktif çitleri al
  const fences = await prisma.geofence.findMany({
    where: { isActive: true, herdId }
  });

  if (fences.length === 0) {
    return { anyInside: true, transitions: [] }; // çit yoksa hep "içeride" say
  }

  // PostGIS ile içeride mi sorgula
  const insideRows = await prisma.$queryRawUnsafe<{ id: string }[]>(`
    SELECT id FROM geofences
    WHERE is_active = true
      AND herd_id = $1
      AND area IS NOT NULL
      AND ST_Contains(
        area::geometry,
        ST_SetSRID(ST_MakePoint($2, $3), 4326)::geometry
      )
  `, herdId, lng, lat);

  const insideIds = new Set(insideRows.map(r => r.id));
  const anyInside = insideIds.size > 0;

  const transitions: GeofenceTransition[] = fences.map(f => {
    const isInside = insideIds.has(f.id);
    let transition: 'enter' | 'exit' | null = null;
    // Hayvan global olarak "inside" idi, şimdi hiçbir çitte yok → exit
    if (prevInside && !anyInside) transition = 'exit';
    if (!prevInside && anyInside) transition = 'enter';
    return {
      geofenceId: f.id,
      geofenceName: f.name,
      alertOnExit: f.alertOnExit,
      alertOnEnter: f.alertOnEnter,
      isInside,
      transition: isInside === anyInside ? transition : null
    };
  });

  return { anyInside, transitions };
}

/**
 * Çitlerden birinin merkezini bulur (geri dönüş hedefi için)
 * Polygon ise centroid, circle ise center
 */
export async function getFenceCenter(fenceId: string): Promise<{ lat: number; lng: number } | null> {
  const result = await prisma.$queryRawUnsafe<{ lat: number; lng: number }[]>(`
    SELECT
      ST_Y(ST_Centroid(area::geometry)) AS lat,
      ST_X(ST_Centroid(area::geometry)) AS lng
    FROM geofences
    WHERE id = $1 AND area IS NOT NULL
  `, fenceId);
  return result[0] || null;
}

/**
 * PostGIS area sütununu polygon koordinatlarından doldurur.
 */
export async function syncFenceArea(fenceId: string, coords: [number, number][]): Promise<void> {
  // İlk ve son noktanın aynı olduğundan emin ol
  const closed = [...coords];
  const [first, last] = [closed[0], closed[closed.length - 1]];
  if (first[0] !== last[0] || first[1] !== last[1]) closed.push(first);

  const wkt = `POLYGON((${closed.map(([lng, lat]) => `${lng} ${lat}`).join(', ')}))`;
  await prisma.$executeRawUnsafe(`
    UPDATE geofences SET area = ST_GeogFromText('SRID=4326;${wkt}') WHERE id = $1
  `, fenceId);
}

/**
 * Circle çitleri için: merkez + yarıçaptan ST_Buffer ile polygon yarat
 */
export async function syncCircleFenceArea(
  fenceId: string,
  centerLng: number,
  centerLat: number,
  radiusM: number
): Promise<void> {
  await prisma.$executeRawUnsafe(`
    UPDATE geofences
    SET area = ST_Buffer(
      ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
      $4
    )::geography
    WHERE id = $1
  `, fenceId, centerLng, centerLat, radiusM);
}
