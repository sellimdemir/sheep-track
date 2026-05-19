// src/routes/health.ts - Sistem durumu
import { Router } from 'express';
import { prisma } from '../db';

const router = Router();

router.get('/', async (_req, res) => {
  const [activeAnimals, outsideFence, unreadAlerts, activeFences, suspiciousHealth, sickAnimals] = await Promise.all([
    prisma.animal.count({ where: { status: 'active' } }),
    prisma.animal.count({ where: { status: 'active', insideGeofence: false } }),
    prisma.alert.count({ where: { isRead: false } }),
    prisma.geofence.count({ where: { isActive: true } }),
    prisma.animal.count({ where: { healthStatus: 'suspicious' } }),
    prisma.animal.count({ where: { healthStatus: 'sick' } })
  ]);

  res.json({
    status: 'ok',
    uptime: process.uptime(),
    active_animals: activeAnimals,
    outside_fence: outsideFence,
    unread_alerts: unreadAlerts,
    active_fences: activeFences,
    suspicious_health: suspiciousHealth,
    sick_animals: sickAnimals
  });
});

export default router;
