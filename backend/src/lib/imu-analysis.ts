// src/lib/imu-analysis.ts - 6 Eksen IMU verisi anomali tespiti

export interface ImuSample {
  ax: number; ay: number; az: number;  // m/s²
  gx: number; gy: number; gz: number;  // deg/s
}

export interface ImuAnalysis {
  accelMag: number;
  gyroMag: number;
  activity: 'resting' | 'grazing' | 'walking' | 'running' | 'abnormal' | 'fall';
  isAnomaly: boolean;
  reason?: string;
}

/**
 * 6 eksen IMU verisinden hayvanın aktivitesini sınıflandırır ve anomali tespiti yapar.
 *
 * Eşikler (literatürdeki tipik koyun davranışına göre):
 * - Resting/yatma: |a| ≈ 9.8 (sadece yerçekimi), gyro ≈ 0
 * - Grazing/otlama: |a| 9.5-10.5, küçük baş hareketleri
 * - Walking: |a| 10-13, hafif salınım
 * - Running: |a| 13-18, yüksek gyro
 * - Fall/düşme: |a| > 25 (çarpışma) veya ani değişim
 * - Abnormal/panik: gyro_mag > 200 deg/s (çırpınma)
 * - Immobility (saatlerce hareketsiz): ayrı bir kontrol (DB sorgusu gerekir)
 */
export function analyzeImuSample(sample: ImuSample): ImuAnalysis {
  const { ax, ay, az, gx, gy, gz } = sample;

  const accelMag = Math.sqrt(ax * ax + ay * ay + az * az);
  const gyroMag = Math.sqrt(gx * gx + gy * gy + gz * gz);

  let activity: ImuAnalysis['activity'] = 'resting';
  let isAnomaly = false;
  let reason: string | undefined;

  // Düşme veya çarpışma
  if (accelMag > 25) {
    activity = 'fall';
    isAnomaly = true;
    reason = `Şiddetli darbe veya düşme tespit edildi (|a|=${accelMag.toFixed(1)} m/s²)`;
  }
  // Panik / çırpınma (yırtıcı, hastalık)
  else if (gyroMag > 200) {
    activity = 'abnormal';
    isAnomaly = true;
    reason = `Aşırı hızlı dönme hareketi (gyro=${gyroMag.toFixed(0)}°/s) — panik veya nöbet olabilir`;
  }
  // Sürekli yoğun aktivite (sürekli koşma → kaçma)
  else if (accelMag > 13) {
    activity = 'running';
  }
  else if (accelMag > 10.5) {
    activity = 'walking';
  }
  else if (accelMag > 9.3) {
    activity = 'grazing';
  }
  else {
    activity = 'resting';
  }

  return { accelMag, gyroMag, activity, isAnomaly, reason };
}

/**
 * Belirli bir hayvan için son N dakikadaki hareketsizliği kontrol eder.
 * Eğer hayvan saatlerce hareketsizse "immobility" uyarısı verilir (ölü/yaralı olabilir).
 */
export async function checkImmobility(
  prismaClient: any,
  animalId: string,
  windowMinutes: number = 120
): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000);
  const recent = await prismaClient.imuReading.findMany({
    where: { animalId, recordedAt: { gte: since } },
    orderBy: { recordedAt: 'desc' },
    take: 100
  });

  if (recent.length < 10) return false; // yetersiz veri

  const activeCount = recent.filter((r: any) => r.activity !== 'resting').length;
  return activeCount === 0; // hiç aktif değil
}

/**
 * Mock IMU verisi üretici (simulator için)
 */
export function generateMockImuSample(activity: 'normal' | 'walking' | 'running' | 'abnormal' | 'fall' = 'normal'): ImuSample {
  const noise = () => (Math.random() - 0.5) * 0.4;

  switch (activity) {
    case 'fall':
      return {
        ax: (Math.random() - 0.5) * 30,
        ay: (Math.random() - 0.5) * 30,
        az: 5 + Math.random() * 25,
        gx: (Math.random() - 0.5) * 100,
        gy: (Math.random() - 0.5) * 100,
        gz: (Math.random() - 0.5) * 100
      };
    case 'abnormal':
      return {
        ax: 0.5 + noise(),
        ay: 0.3 + noise(),
        az: 9.8 + noise() * 3,
        gx: (Math.random() - 0.5) * 400,
        gy: (Math.random() - 0.5) * 400,
        gz: (Math.random() - 0.5) * 400
      };
    case 'running':
      return {
        ax: 2 + noise() * 2,
        ay: 1 + noise() * 2,
        az: 11 + noise() * 3,
        gx: (Math.random() - 0.5) * 80,
        gy: (Math.random() - 0.5) * 80,
        gz: (Math.random() - 0.5) * 60
      };
    case 'walking':
      return {
        ax: 0.5 + noise(),
        ay: 0.3 + noise(),
        az: 10 + noise(),
        gx: (Math.random() - 0.5) * 30,
        gy: (Math.random() - 0.5) * 30,
        gz: (Math.random() - 0.5) * 20
      };
    case 'normal':
    default:
      return {
        ax: noise(),
        ay: noise(),
        az: 9.81 + noise() * 0.3,
        gx: (Math.random() - 0.5) * 5,
        gy: (Math.random() - 0.5) * 5,
        gz: (Math.random() - 0.5) * 5
      };
  }
}
