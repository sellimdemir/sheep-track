// src/lib/simulator.ts - Mock LoRa Gateway
// Hayvan hareket modeli: normal yürüme + bazen kaçma + sonra eve dönüş
// IMU verisi de üretir (anomali olasılığıyla)

import http from 'http';
import { prisma } from '../db';
import { generateMockImuSample } from './imu-analysis';

interface AnimalState {
  heading: number;
  mode: 'normal' | 'escaping' | 'returning';
  modeUntil: number;        // ms timestamp
  homeLat: number;          // başlangıç/dönüş noktası
  homeLng: number;
  imuMode: 'normal' | 'walking' | 'running' | 'abnormal' | 'fall';
  imuModeUntil: number;
}

export class FlockSimulator {
  private intervalMs: number;
  private escapeProb: number;
  private imuAnomalyProb: number;
  private port: number;
  private gatewayKey: string;
  private states = new Map<string, AnimalState>();
  private timer: NodeJS.Timeout | null = null;
  private imuTimer: NodeJS.Timeout | null = null;

  // Başlangıç merkezi - kullanıcının istediği koordinat
  private readonly HOME_LAT = 40.372100;
  private readonly HOME_LNG = 39.833367;

  constructor(opts: {
    port?: number;
    intervalMs?: number;
    escapeProb?: number;
    imuAnomalyProb?: number;
    gatewayKey?: string;
  } = {}) {
    this.port = opts.port ?? 3001;
    this.intervalMs = opts.intervalMs ?? 5000;
    this.escapeProb = opts.escapeProb ?? 0.04;
    this.imuAnomalyProb = opts.imuAnomalyProb ?? 0.02;
    this.gatewayKey = opts.gatewayKey ?? 'mock-gateway-key-dev';
  }

  async start() {
    if (this.timer) return;
    console.log(`🐑 Mock LoRa Gateway başlatılıyor (lokasyon ${this.intervalMs / 1000}s, IMU 3s)`);

    // Başlangıç state'leri
    const animals = await prisma.animal.findMany({
      where: { status: 'active' },
      select: { id: true, lastLat: true, lastLng: true }
    });

    animals.forEach(a => {
      this.states.set(a.id, {
        heading: Math.random() * 2 * Math.PI,
        mode: 'normal',
        modeUntil: 0,
        homeLat: a.lastLat ?? this.HOME_LAT,
        homeLng: a.lastLng ?? this.HOME_LNG,
        imuMode: 'walking',
        imuModeUntil: Date.now() + 10000
      });
    });

    this.timer = setInterval(() => this.locationTick(), this.intervalMs);
    this.imuTimer = setInterval(() => this.imuTick(), 3000);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    if (this.imuTimer) clearInterval(this.imuTimer);
    this.timer = null;
    this.imuTimer = null;
  }

  private async locationTick() {
    const animals = await prisma.animal.findMany({
      where: { status: 'active' },
      select: { id: true, deviceId: true, lastLat: true, lastLng: true, batteryLevel: true, insideGeofence: true }
    });

    for (const animal of animals) {
      if (!animal.deviceId || animal.lastLat == null || animal.lastLng == null) continue;

      let state = this.states.get(animal.id);
      if (!state) {
        state = {
          heading: Math.random() * 2 * Math.PI,
          mode: 'normal',
          modeUntil: 0,
          homeLat: this.HOME_LAT,
          homeLng: this.HOME_LNG,
          imuMode: 'walking',
          imuModeUntil: 0
        };
        this.states.set(animal.id, state);
      }

      const now = Date.now();

      // ===== MOD GEÇİŞLERİ =====
      // 1. Normal -> Escaping (rastgele)
      if (state.mode === 'normal' && Math.random() < this.escapeProb) {
        state.mode = 'escaping';
        state.modeUntil = now + (30_000 + Math.random() * 30_000); // 30-60sn kaçacak
        state.heading = Math.random() * 2 * Math.PI;
        state.imuMode = 'running';
        state.imuModeUntil = now + 60_000;
      }
      // 2. Escaping süresi doldu veya çitten çok uzaklaştı -> Returning
      else if (state.mode === 'escaping' && now > state.modeUntil) {
        state.mode = 'returning';
        // Returning hedefi: home noktası
      }
      // 3. Returning -> eve yaklaştıysa Normal'e dön
      else if (state.mode === 'returning') {
        const distToHome = this.distance(animal.lastLat, animal.lastLng, state.homeLat, state.homeLng);
        if (distToHome < 30) {  // 30 metreden yakınsa
          state.mode = 'normal';
          state.imuMode = 'walking';
        }
      }

      // ===== YENİ KONUM HESAPLA =====
      let newLat: number, newLng: number;

      if (state.mode === 'returning') {
        // Eve doğru yön
        const dy = state.homeLat - animal.lastLat;
        const dx = state.homeLng - animal.lastLng;
        const angleToHome = Math.atan2(dy, dx);
        // Adım büyüklüğü
        const step = 0.00025;
        newLat = animal.lastLat + Math.sin(angleToHome) * step;
        newLng = animal.lastLng + Math.cos(angleToHome) * step;
      } else {
        // Yön hafifçe değişsin
        state.heading += (Math.random() - 0.5) * 0.5;
        const step = state.mode === 'escaping' ? 0.00025 : 0.00008;
        newLat = animal.lastLat + Math.sin(state.heading) * step;
        newLng = animal.lastLng + Math.cos(state.heading) * step;
      }

      // Batarya azalsın (rastgele 1 puan, ~%10 ihtimal)
      const newBattery = Math.max(0, animal.batteryLevel - (Math.random() < 0.08 ? 1 : 0));

      // Ingest endpoint'ine gönder
      this.sendIngest('/api/devices/location', {
        device_id: animal.deviceId,
        lat: newLat,
        lng: newLng,
        accuracy: 3 + Math.random() * 5,
        battery: newBattery,
        rssi: -60 - Math.floor(Math.random() * 40),
        timestamp: new Date().toISOString()
      });
    }
  }

  private async imuTick() {
    const animals = await prisma.animal.findMany({
      where: { status: 'active' },
      select: { id: true, deviceId: true }
    });

    const now = Date.now();

    for (const animal of animals) {
      if (!animal.deviceId) continue;
      const state = this.states.get(animal.id);
      if (!state) continue;

      // IMU modu değişimi
      if (now > state.imuModeUntil) {
        const roll = Math.random();
        if (roll < this.imuAnomalyProb) {
          // Anomali: %50 fall, %50 abnormal
          state.imuMode = Math.random() < 0.5 ? 'fall' : 'abnormal';
          state.imuModeUntil = now + 5000; // 5sn anomali
        } else if (state.mode === 'escaping' || state.mode === 'returning') {
          state.imuMode = 'running';
          state.imuModeUntil = now + 10000;
        } else if (roll < 0.6) {
          state.imuMode = 'walking';
          state.imuModeUntil = now + (15000 + Math.random() * 30000);
        } else {
          state.imuMode = 'normal'; // resting/grazing
          state.imuModeUntil = now + (15000 + Math.random() * 30000);
        }
      }

      const sample = generateMockImuSample(state.imuMode);
      this.sendIngest('/api/devices/imu', {
        device_id: animal.deviceId,
        ax: sample.ax, ay: sample.ay, az: sample.az,
        gx: sample.gx, gy: sample.gy, gz: sample.gz,
        timestamp: new Date().toISOString()
      });
    }
  }

  private distance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000;
    const toRad = (d: number) => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  private sendIngest(path: string, payload: object) {
    const body = JSON.stringify(payload);
    const req = http.request({
      hostname: '127.0.0.1',
      port: this.port,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'X-Gateway-Key': this.gatewayKey
      }
    }, (res) => { res.on('data', () => {}); });
    req.on('error', (err: any) => {
      if (err.code !== 'ECONNREFUSED') console.error('Simulator hata:', err.message);
    });
    req.write(body);
    req.end();
  }
}
