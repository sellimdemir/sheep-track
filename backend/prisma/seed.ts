// prisma/seed.ts - Demo veriler
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Kullanıcının istediği başlangıç koordinatları
const HOME_LAT = 40.372100;
const HOME_LNG = 39.833367;

async function main() {
  console.log('🌱 Seed başlatılıyor...');

  await prisma.alert.deleteMany();
  await prisma.imuReading.deleteMany();
  await prisma.healthRecord.deleteMany();
  await prisma.deviceLog.deleteMany();
  await prisma.locationHistory.deleteMany();
  await prisma.geofence.deleteMany();
  await prisma.animal.deleteMany();
  await prisma.herd.deleteMany();

  const herd = await prisma.herd.create({
    data: {
      id: 'herd-demo-001',
      name: 'Demirler Çiftliği',
      description: 'Gümüşhane demo sürüsü'
    }
  });

  const seedAnimals = [
    { tag: 'TR-34-001', species: 'Koyun', breed: 'Akkaraman',     gender: 'Dişi',  battery: 85, weight: 52, color: 'Beyaz' },
    { tag: 'TR-34-002', species: 'Keçi',  breed: 'Kıl Keçisi',    gender: 'Dişi',  battery: 42, weight: 38, color: 'Siyah' },
    { tag: 'TR-34-003', species: 'Koyun', breed: 'Morkaraman',    gender: 'Erkek', battery: 76, weight: 65, color: 'Kahve' },
    { tag: 'TR-34-004', species: 'Keçi',  breed: 'Ankara Keçisi', gender: 'Dişi',  battery: 91, weight: 35, color: 'Beyaz' },
    { tag: 'TR-34-005', species: 'Koyun', breed: 'Akkaraman',     gender: 'Dişi',  battery: 67, weight: 48, color: 'Beyaz' },
    { tag: 'TR-34-006', species: 'Koyun', breed: 'İvesi',         gender: 'Erkek', battery: 23, weight: 70, color: 'Kahve' },
    { tag: 'TR-34-007', species: 'Keçi',  breed: 'Kıl Keçisi',    gender: 'Erkek', battery: 88, weight: 42, color: 'Siyah-Beyaz' },
    { tag: 'TR-34-008', species: 'Koyun', breed: 'Morkaraman',    gender: 'Dişi',  battery: 55, weight: 50, color: 'Gri' }
  ];

  for (let i = 0; i < seedAnimals.length; i++) {
    const a = seedAnimals[i];
    // Başlangıçta hepsi merkez nokta etrafında küçük bir dağılımda olsun
    const lat = HOME_LAT + (Math.random() - 0.5) * 0.0008;
    const lng = HOME_LNG + (Math.random() - 0.5) * 0.0008;

    await prisma.animal.create({
      data: {
        id: `animal-${a.tag.toLowerCase()}`,
        herdId: herd.id,
        tagId: a.tag,
        rfidUid: `04${Math.random().toString(16).substring(2, 10).toUpperCase()}`,
        deviceId: `ESP32-${(i + 1).toString().padStart(4, '0')}`,
        species: a.species,
        breed: a.breed,
        gender: a.gender,
        birthDate: new Date(2022 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        weightKg: a.weight,
        color: a.color,
        status: 'active',
        lastLat: lat,
        lastLng: lng,
        lastSeenAt: new Date(),
        batteryLevel: a.battery,
        healthStatus: 'healthy'
      }
    });
  }

  // Demo sanal çit (Ana Mera) - başlangıç noktası etrafında ~250m yarıçaplı poligon
  const fenceCoords: [number, number][] = [
    [HOME_LNG - 0.0025, HOME_LAT - 0.0018],
    [HOME_LNG + 0.0025, HOME_LAT - 0.0018],
    [HOME_LNG + 0.0030, HOME_LAT + 0.0008],
    [HOME_LNG + 0.0015, HOME_LAT + 0.0022],
    [HOME_LNG - 0.0015, HOME_LAT + 0.0022],
    [HOME_LNG - 0.0030, HOME_LAT + 0.0008],
    [HOME_LNG - 0.0025, HOME_LAT - 0.0018]
  ];

  const fence = await prisma.geofence.create({
    data: {
      id: 'fence-demo-001',
      herdId: herd.id,
      name: 'Ana Mera',
      fenceType: 'polygon',
      geometryJson: JSON.stringify(fenceCoords),
      color: '#16a34a',
      isActive: true,
      alertOnExit: true,
      alertOnEnter: false
    }
  });

  // PostGIS area sütununu doldur
  const wktPoints = fenceCoords.map(([lng, lat]) => `${lng} ${lat}`).join(', ');
  const wktPolygon = `POLYGON((${wktPoints}))`;
  await prisma.$executeRawUnsafe(`
    UPDATE geofences SET area = ST_GeogFromText('SRID=4326;${wktPolygon}') WHERE id = $1
  `, fence.id);

  // Birkaç demo sağlık kaydı
  await prisma.healthRecord.createMany({
    data: [
      {
        id: 'hr-001',
        animalId: 'animal-tr-34-001',
        recordType: 'vaccination',
        title: 'Şap Aşısı',
        description: 'Yıllık şap aşısı yapıldı',
        vetName: 'Dr. Ahmet Yılmaz',
        medication: 'AFTOSAN VAC',
        cost: 45.00,
        nextDueDate: new Date('2027-04-15'),
        recordedAt: new Date('2026-04-15')
      },
      {
        id: 'hr-002',
        animalId: 'animal-tr-34-006',
        recordType: 'treatment',
        title: 'Topallık Tedavisi',
        description: 'Sol arka ayakta yangı tespit edildi, antibiyotik tedavisi başlandı',
        vetName: 'Dr. Ahmet Yılmaz',
        medication: 'Penicillin G',
        cost: 120.00,
        recordedAt: new Date('2026-05-10')
      }
    ]
  });

  console.log(`✓ ${seedAnimals.length} hayvan eklendi (başlangıç: ${HOME_LAT}, ${HOME_LNG})`);
  console.log(`✓ 1 sanal çit eklendi (Ana Mera, ~250m yarıçap)`);
  console.log(`✓ 2 sağlık kaydı eklendi`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
