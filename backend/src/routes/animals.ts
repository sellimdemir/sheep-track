// src/routes/animals.ts
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';

const router = Router();

// Tüm hayvanlar
router.get('/', async (req, res) => {
  const { status, search, herdId } = req.query;
  const where: any = {};
  if (status) where.status = status;
  if (herdId) where.herdId = herdId;
  if (search) {
    where.OR = [
      { tagId: { contains: String(search), mode: 'insensitive' } },
      { breed: { contains: String(search), mode: 'insensitive' } },
      { species: { contains: String(search), mode: 'insensitive' } },
      { rfidUid: { contains: String(search), mode: 'insensitive' } }
    ];
  }
  const animals = await prisma.animal.findMany({ where, orderBy: { tagId: 'asc' } });
  res.json(animals);
});

// Anlık konumlar (harita için, hafif)
router.get('/live-locations', async (req, res) => {
  const animals = await prisma.animal.findMany({
    where: { status: 'active' },
    select: {
      id: true, tagId: true, species: true, breed: true,
      lastLat: true, lastLng: true, batteryLevel: true,
      insideGeofence: true, healthStatus: true, lastSeenAt: true, status: true
    }
  });
  res.json(animals);
});

// RFID UID'den hayvan bul (RFID okuyucu için)
router.get('/by-rfid/:rfid', async (req, res) => {
  const animal = await prisma.animal.findUnique({ where: { rfidUid: req.params.rfid } });
  if (!animal) return res.status(404).json({ error: 'Bu RFID ile eşleşen hayvan yok' });
  res.json(animal);
});

// Tek hayvan + ilişkili veriler
router.get('/:id', async (req, res) => {
  const animal = await prisma.animal.findUnique({
    where: { id: req.params.id },
    include: {
      healthRecords: { orderBy: { recordedAt: 'desc' }, take: 20 },
      _count: { select: { alerts: true, imuReadings: true, locationHistory: true } }
    }
  });
  if (!animal) return res.status(404).json({ error: 'Hayvan bulunamadı' });
  res.json(animal);
});

// Konum geçmişi
router.get('/:id/location-history', async (req, res) => {
  const limit = Math.min(parseInt(String(req.query.limit ?? 200)), 1000);
  const history = await prisma.locationHistory.findMany({
    where: { animalId: req.params.id },
    orderBy: { recordedAt: 'desc' },
    take: limit,
    select: { lat: true, lng: true, batteryLevel: true, recordedAt: true }
  });
  res.json(history);
});

// IMU geçmişi
router.get('/:id/imu-history', async (req, res) => {
  const limit = Math.min(parseInt(String(req.query.limit ?? 100)), 500);
  const onlyAnomaly = req.query.onlyAnomaly === 'true';
  const readings = await prisma.imuReading.findMany({
    where: {
      animalId: req.params.id,
      ...(onlyAnomaly ? { isAnomaly: true } : {})
    },
    orderBy: { recordedAt: 'desc' },
    take: limit
  });
  res.json(readings.map(r => ({ ...r, id: r.id.toString() })));
});

// Yeni hayvan kayıt schema'sı
const createSchema = z.object({
  tagId: z.string().min(1),
  rfidUid: z.string().optional().nullable(),
  deviceId: z.string().optional().nullable(),
  species: z.string().optional(),
  breed: z.string().optional(),
  gender: z.string().optional(),
  birthDate: z.string().optional().nullable(),  // ISO date string
  weightKg: z.number().optional().nullable(),
  color: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  herdId: z.string().optional()
});

// Yeni hayvan
router.post('/', async (req, res) => {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const data = parse.data;
  try {
    const animal = await prisma.animal.create({
      data: {
        ...data,
        herdId: data.herdId ?? 'herd-demo-001',
        birthDate: data.birthDate ? new Date(data.birthDate) : null,
        // başlangıç konumu: ana mera merkezi
        lastLat: 40.372100,
        lastLng: 39.833367,
        lastSeenAt: new Date()
      }
    });
    res.status(201).json(animal);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Hayvan güncelle (profil düzenleme)
const updateSchema = createSchema.partial();
router.put('/:id', async (req, res) => {
  const parse = updateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const data = parse.data;
  try {
    const animal = await prisma.animal.update({
      where: { id: req.params.id },
      data: {
        ...data,
        birthDate: data.birthDate ? new Date(data.birthDate) : undefined
      }
    });
    res.json(animal);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Hayvan sil
router.delete('/:id', async (req, res) => {
  await prisma.animal.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Sağlık kaydı ekle
router.post('/:id/health', async (req, res) => {
  const schema = z.object({
    recordType: z.enum(['vaccination', 'treatment', 'birth', 'disease', 'checkup']),
    title: z.string().min(1),
    description: z.string().optional(),
    vetName: z.string().optional(),
    medication: z.string().optional(),
    cost: z.number().optional(),
    nextDueDate: z.string().optional(),
    recordedAt: z.string().optional()
  });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const record = await prisma.healthRecord.create({
    data: {
      animalId: req.params.id,
      ...parse.data,
      nextDueDate: parse.data.nextDueDate ? new Date(parse.data.nextDueDate) : null,
      recordedAt: parse.data.recordedAt ? new Date(parse.data.recordedAt) : new Date()
    }
  });
  res.status(201).json(record);
});

export default router;
