// src/routes/alerts.ts
import { Router } from 'express';
import { prisma } from '../db';

const router = Router();

router.get('/', async (req, res) => {
  const { is_read, type, limit = 100 } = req.query;
  const where: any = {};
  if (is_read === 'true') where.isRead = true;
  if (is_read === 'false') where.isRead = false;
  if (type) where.alertType = type;

  const alerts = await prisma.alert.findMany({
    where,
    include: { animal: { select: { tagId: true, species: true } } },
    orderBy: { createdAt: 'desc' },
    take: Math.min(parseInt(String(limit)), 500)
  });
  res.json(alerts);
});

router.put('/:id/read', async (req, res) => {
  await prisma.alert.update({ where: { id: parseInt(req.params.id) }, data: { isRead: true } });
  res.json({ ok: true });
});

router.put('/:id/resolve', async (req, res) => {
  await prisma.alert.update({
    where: { id: parseInt(req.params.id) },
    data: { isRead: true, isResolved: true }
  });
  res.json({ ok: true });
});

router.put('/read-all', async (_req, res) => {
  await prisma.alert.updateMany({ data: { isRead: true } });
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  await prisma.alert.delete({ where: { id: parseInt(req.params.id) } });
  res.json({ ok: true });
});

export default router;
