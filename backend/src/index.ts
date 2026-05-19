// src/index.ts - Ana sunucu (Express + Socket.io + Simulator)
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';

import animalsRouter from './routes/animals';
import buildDevicesRouter from './routes/devices';
import geofencesRouter from './routes/geofences';
import alertsRouter from './routes/alerts';
import healthRouter from './routes/health';
import { FlockSimulator } from './lib/simulator';

const PORT = Number(process.env.PORT) || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',') }
});

app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '1mb' }));

// Routes
app.use('/api/animals', animalsRouter);
app.use('/api/devices', buildDevicesRouter(io));
app.use('/api/geofences', geofencesRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/health', healthRouter);

// 404
app.use((req, res) => res.status(404).json({ error: 'Endpoint bulunamadı' }));

// Error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

io.on('connection', (socket) => {
  console.log(`🔌 Web istemcisi bağlandı (${socket.id})`);
  socket.on('disconnect', () => console.log(`🔌 İstemci ayrıldı (${socket.id})`));
});

server.listen(PORT, () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('  🐑 Sheep Tracker Pro - Backend');
  console.log('  Gümüşhane Üniversitesi - Bitirme Projesi');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`  ✓ HTTP API        : http://localhost:${PORT}`);
  console.log(`  ✓ WebSocket       : ws://localhost:${PORT}`);
  console.log(`  ✓ CORS origin     : ${CORS_ORIGIN}`);
  console.log('═══════════════════════════════════════════════════════');
  console.log('');

  // Mock simulator
  if (process.env.DISABLE_SIMULATOR !== 'true') {
    const simulator = new FlockSimulator({
      port: PORT,
      intervalMs: 5000,
      escapeProb: 0.04,
      imuAnomalyProb: 0.015,
      gatewayKey: process.env.GATEWAY_KEY
    });
    simulator.start().catch(err => console.error('Simulator hatası:', err));
  } else {
    console.log('🚫 Simulator devre dışı (DISABLE_SIMULATOR=true)');
  }
});

process.on('SIGINT', () => { console.log('\n🛑 Kapatılıyor...'); process.exit(0); });
process.on('SIGTERM', () => { console.log('\n🛑 Kapatılıyor...'); process.exit(0); });
