// src/routes/geofences.ts
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { syncFenceArea, syncCircleFenceArea } from '../lib/geofence';

const router = Router();

router.get('/', async (req, res) => {
  const fences = await prisma.geofence.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(fences.map(f => ({ ...f, geometry: JSON.parse(f.geometryJson) })));
});

router.get('/:id', async (req, res) => {
  const f = await prisma.geofence.findUnique({ where: { id: req.params.id } });
  if (!f) return res.status(404).json({ error: 'Çit bulunamadı' });
  res.json({ ...f, geometry: JSON.parse(f.geometryJson) });
});

// Yeni çit
const createSchema = z.object({
  name: z.string().min(1),
  fenceType: z.enum(['polygon', 'circle']),
  geometry: z.any(),  // polygon: [[lng,lat],...], circle: {center:[lng,lat],radius_m}
  color: z.string().optional(),
  alertOnExit: z.boolean().optional(),
  alertOnEnter: z.boolean().optional(),
  herdId: z.string().optional()
});

router.post('/', async (req, res) => {
  const parse = createSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const data = parse.data;
  const fence = await prisma.geofence.create({
    data: {
      herdId: data.herdId ?? 'herd-demo-001',
      name: data.name,
      fenceType: data.fenceType,
      geometryJson: JSON.stringify(data.geometry),
      color: data.color ?? '#C8102E',
      alertOnExit: data.alertOnExit ?? true,
      alertOnEnter: data.alertOnEnter ?? false
    }
  });

  // PostGIS area sütununu doldur
  if (data.fenceType === 'polygon') {
    await syncFenceArea(fence.id, data.geometry);
  } else {
    const { center, radius_m } = data.geometry;
    await syncCircleFenceArea(fence.id, center[0], center[1], radius_m);
  }

  res.status(201).json({ ...fence, geometry: data.geometry });
});

// Güncelle
const updateSchema = z.object({
  name: z.string().optional(),
  geometry: z.any().optional(),
  color: z.string().optional(),
  isActive: z.boolean().optional(),
  alertOnExit: z.boolean().optional(),
  alertOnEnter: z.boolean().optional()
});

router.put('/:id', async (req, res) => {
  const parse = updateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });

  const data = parse.data;
  const existing = await prisma.geofence.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Çit bulunamadı' });

  const updated = await prisma.geofence.update({
    where: { id: req.params.id },
    data: {
      ...data,
      geometryJson: data.geometry ? JSON.stringify(data.geometry) : undefined,
      geometry: undefined
    } as any
  });

  // Geometri değişirse PostGIS area'yı yeniden hesapla
  if (data.geometry) {
    if (existing.fenceType === 'polygon') {
      await syncFenceArea(updated.id, data.geometry);
    } else {
      const { center, radius_m } = data.geometry;
      await syncCircleFenceArea(updated.id, center[0], center[1], radius_m);
    }
  }

  res.json({ ...updated, geometry: JSON.parse(updated.geometryJson) });
});

router.delete('/:id', async (req, res) => {
  await prisma.geofence.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default router;
