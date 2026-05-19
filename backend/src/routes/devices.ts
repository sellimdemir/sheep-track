// src/routes/devices.ts
// Gateway veri alım endpoint'leri:
//   POST /api/devices/location - GPS konum
//   POST /api/devices/imu      - IMU sensör verisi

import { Router, type Request, type Response, type NextFunction } from 'express';
import type { Server as SocketServer } from 'socket.io';
import { z } from 'zod';
import { prisma } from '../db';
import { checkGeofences } from '../lib/geofence';
import { analyzeImuSample } from '../lib/imu-analysis';

const GATEWAY_KEY = process.env.GATEWAY_KEY || 'mock-gateway-key-dev';

function authenticate(req: Request, res: Response, next: NextFunction) {
  const key = req.headers['x-gateway-key'];
  if (key !== GATEWAY_KEY) {
    return res.status(401).json({ error: 'Geçersiz gateway anahtarı' });
  }
  next();
}

export default function buildRouter(io: SocketServer) {
  const router = Router();

  // ============ LOKASYON INGEST ============
  const locationSchema = z.object({
    device_id: z.string(),
    lat: z.number(),
    lng: z.number(),
    accuracy: z.number().optional(),
    battery: z.number().int().min(0).max(100).optional(),
    rssi: z.number().int().optional(),
    timestamp: z.string().optional()
  });

  router.post('/location', authenticate, async (req, res) => {
    const parse = locationSchema.safeParse(req.body);
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

    const { device_id, lat, lng, accuracy, battery, rssi, timestamp } = parse.data;

    const animal = await prisma.animal.findUnique({ where: { deviceId: device_id } });
    if (!animal) return res.status(404).json({ error: 'Bu cihaza atanmış hayvan yok' });

    const prevInside = animal.insideGeofence;

    // Konum geçmişi
    await prisma.locationHistory.create({
      data: {
        animalId: animal.id,
        lat, lng,
        accuracyM: accuracy ?? null,
        batteryLevel: battery ?? null
      }
    });

    // Cihaz log
    await prisma.deviceLog.create({
      data: { deviceId: device_id, animalId: animal.id, batteryLevel: battery ?? null, rssi: rssi ?? null }
    });

    // Çit kontrolü
    const { anyInside, transitions } = await checkGeofences(lat, lng, animal.herdId, prevInside);

    // Hayvanı güncelle
    const updated = await prisma.animal.update({
      where: { id: animal.id },
      data: {
        lastLat: lat,
        lastLng: lng,
        lastSeenAt: new Date(),
        batteryLevel: battery ?? animal.batteryLevel,
        insideGeofence: anyInside
      }
    });

    // WebSocket yayını
    io.emit('location:update', {
      animal_id: animal.id,
      tag_id: animal.tagId,
      species: animal.species,
      lat, lng,
      battery: battery ?? animal.batteryLevel,
      inside_geofence: anyInside,
      health_status: animal.healthStatus,
      timestamp: timestamp || new Date().toISOString()
    });

    // Geçiş uyarıları
    for (const t of transitions) {
      if (!t.transition) continue;
      const isExit = t.transition === 'exit';
      if (isExit && !t.alertOnExit) continue;
      if (!isExit && !t.alertOnEnter) continue;

      const message = isExit
        ? `${animal.tagId} (${animal.species}) "${t.geofenceName}" çitinin dışına çıktı!`
        : `${animal.tagId} (${animal.species}) "${t.geofenceName}" çitine girdi.`;

      const alert = await prisma.alert.create({
        data: {
          animalId: animal.id,
          geofenceId: t.geofenceId,
          alertType: isExit ? 'geofence_exit' : 'geofence_enter',
          severity: isExit ? 'critical' : 'info',
          message, lat, lng
        }
      });
      io.emit('alert:new', alert);
      console.log(`⚠️  ${message}`);
    }

    // Düşük batarya eşiği geçişi
    const LOW = 25;
    if (battery != null && battery <= LOW && animal.batteryLevel > LOW) {
      const msg = `${animal.tagId} bataryası kritik: %${battery}`;
      const alert = await prisma.alert.create({
        data: { animalId: animal.id, alertType: 'low_battery', severity: 'warning', message: msg, lat, lng }
      });
      io.emit('alert:new', alert);
      console.log(`🔋 ${msg}`);
    }

    res.json({ ok: true, animal_id: animal.id, inside_geofence: anyInside });
  });

  // ============ IMU INGEST ============
  const imuSchema = z.object({
    device_id: z.string(),
    ax: z.number(), ay: z.number(), az: z.number(),
    gx: z.number(), gy: z.number(), gz: z.number(),
    timestamp: z.string().optional()
  });

  router.post('/imu', authenticate, async (req, res) => {
    const parse = imuSchema.safeParse(req.body);
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

    const { device_id, ax, ay, az, gx, gy, gz } = parse.data;
    const animal = await prisma.animal.findUnique({ where: { deviceId: device_id } });
    if (!animal) return res.status(404).json({ error: 'Bu cihaza atanmış hayvan yok' });

    // IMU analizi
    const analysis = analyzeImuSample({ ax, ay, az, gx, gy, gz });

    // Kaydet
    const reading = await prisma.imuReading.create({
      data: {
        animalId: animal.id,
        accelX: ax, accelY: ay, accelZ: az, accelMag: analysis.accelMag,
        gyroX: gx, gyroY: gy, gyroZ: gz, gyroMag: analysis.gyroMag,
        activity: analysis.activity,
        isAnomaly: analysis.isAnomaly
      }
    });

    // Anomali varsa uyarı tetikle (sık anomali olursa spam olmaması için son 1 dakika kontrolü)
    if (analysis.isAnomaly) {
      const recentSimilar = await prisma.alert.count({
        where: {
          animalId: animal.id,
          alertType: { in: ['abnormal_motion', 'fall_detected'] },
          createdAt: { gte: new Date(Date.now() - 60_000) }
        }
      });

      if (recentSimilar === 0) {
        const isFall = analysis.activity === 'fall';
        const message = `${animal.tagId} - ${analysis.reason ?? 'Anormal hareket tespit edildi'}`;
        const alert = await prisma.alert.create({
          data: {
            animalId: animal.id,
            alertType: isFall ? 'fall_detected' : 'abnormal_motion',
            severity: isFall ? 'critical' : 'warning',
            message,
            lat: animal.lastLat,
            lng: animal.lastLng
          }
        });

        // Hayvanın sağlık durumunu güncelle
        await prisma.animal.update({
          where: { id: animal.id },
          data: { healthStatus: isFall ? 'sick' : 'suspicious' }
        });

        io.emit('alert:new', alert);
        io.emit('imu:anomaly', {
          animal_id: animal.id,
          tag_id: animal.tagId,
          activity: analysis.activity,
          accel_mag: analysis.accelMag,
          gyro_mag: analysis.gyroMag
        });
        console.log(`🚨 ${message}`);
      }
    }

    // Genel IMU yayını (gerçek zamanlı grafik için)
    io.emit('imu:update', {
      animal_id: animal.id,
      accel_mag: analysis.accelMag,
      gyro_mag: analysis.gyroMag,
      activity: analysis.activity,
      timestamp: new Date().toISOString()
    });

    res.json({ ok: true, ...analysis, id: reading.id.toString() });
  });

  return router;
}
