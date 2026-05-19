# 🐑 Sheep Tracker Pro

**Küçükbaş Hayvanlar İçin Akıllı Kimliklendirme ve Konum Takip Platformu** — production-grade web + mobil çözüm.

Gümüşhane Üniversitesi · Bitirme Projesi · Selim Demir · Enes Çelik · Gerçek Solmaz

## 🎯 Özellikler

- 🗺️ **Google Maps tabanlı canlı harita** — sürünün gerçek zamanlı konumu
- 🛡️ **Sanal çit (Geofence)** — poligon/daire/dikdörtgen çizimi, PostGIS ile milisaniye sorgulaması, otomatik uyarı
- 📡 **RFID kimliklendirme** — RFID UID ile hayvan kayıt/sorgulama
- 🐑 **Hayvan profili** — yaş, cinsiyet, ırk, ağırlık, renk, notlar, sağlık geçmişi
- 🤸 **6 Eksenli IMU anomali tespiti** — düşme, panik, anormal hareket otomatik algılanıp uyarı tetikler
- ❤️ **Sağlık takibi** — aşı, tedavi, hastalık, doğum kayıtları + sağlık dashboardu
- 🔔 **Çoklu kanal bildirim** — toast, browser push, mobile push (Expo Notifications)
- 📱 **Mobil uygulama** — Android & iOS, aynı backend'i tüketir
- 🤖 **Mock simülatör** — donanım yokken hayvanlar gerçekçi şekilde hareket eder; çitten çıkanlar **30-60sn sonra eve döner**
- 🐳 **Docker ile tek komutta deploy** — DigitalOcean'a hazır

## 📋 Stack

| Katman   | Teknoloji |
|----------|-----------|
| Frontend | Next.js 14 · TypeScript · Tailwind · Google Maps · Zustand · Socket.io |
| Backend  | Node.js · Express · TypeScript · Prisma · Socket.io · Zod |
| Database | PostgreSQL 16 + **PostGIS 3.4** |
| Mobile   | React Native · Expo · Expo Router · react-native-maps |
| Deploy   | Docker · Docker Compose · DigitalOcean |

## 🏗 Mimari

```
   ┌──────────┐    ┌──────────┐    ┌──────────┐
   │   Tasma  │    │  Mock    │    │   Web    │
   │  ESP32   │    │ Gateway  │    │ Browser  │
   │  +LoRa   │    └────┬─────┘    └────┬─────┘
   │  +IMU    │         │               │
   │  +RFID   │         ▼               ▼
   └────┬─────┘    ┌────────────────────────┐
        │          │   Backend (Express)    │
        ▼          │  /api/devices/location │
   ┌──────────┐    │  /api/devices/imu      │
   │ Real LoRa│───▶│  /api/animals          │
   │  Gateway │    │  /api/geofences        │
   └──────────┘    │  /api/alerts           │
                   │  Socket.io (real-time) │
                   └───────────┬────────────┘
                               │
                       ┌───────┴────────┐
                       ▼                ▼
                ┌─────────────┐   ┌──────────┐
                │PostgreSQL   │   │   Mobil  │
                │  + PostGIS  │   │   App    │
                └─────────────┘   └──────────┘
```

## 🚀 Lokal Geliştirme

### Gereksinimler
- **Node.js 20+** · https://nodejs.org
- **Docker Desktop** · https://www.docker.com/products/docker-desktop/
- **Google Maps API Key** · https://console.cloud.google.com/

### Google Maps API Key
1. Google Cloud Console'da yeni proje aç
2. APIs & Services → Library → şunları enable et:
   - Maps JavaScript API
   - Drawing API
   - Maps SDK for Android (mobil için)
   - Maps SDK for iOS (mobil için)
3. Credentials → Create Credentials → API Key
4. (Önerilen) Key'i HTTP referrer ile kısıtla

### 1. Veritabanını başlat
```bash
docker compose up -d
docker ps  # sheep-tracker-db healthy görmeli
```

### 2. Backend
```bash
cd backend
npm install
npm run db:setup    # Prisma migrate + seed (8 hayvan, 1 çit, 2 sağlık kaydı)
npm run dev         # http://localhost:3001
```

Beklenen çıktı:
```
═══════════════════════════════════════════════════════
  🐑 Sheep Tracker Pro - Backend
═══════════════════════════════════════════════════════
  ✓ HTTP API        : http://localhost:3001
  ✓ WebSocket       : ws://localhost:3001
═══════════════════════════════════════════════════════
🐑 Mock LoRa Gateway başlatılıyor (lokasyon 5s, IMU 3s)
```

### 3. Frontend (Web)
Yeni terminal:
```bash
cd frontend
npm install
cp .env.local.example .env.local
```

`.env.local` dosyasını aç ve Google Maps API key'ini yapıştır:
```
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyXXX
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=http://localhost:3001
```

```bash
npm run dev          # http://localhost:3000
```

### 4. Mobil (opsiyonel)
Yeni terminal:
```bash
cd mobile
npm install
```

`app.json` dosyasındaki `YOUR_GOOGLE_MAPS_API_KEY` yerlerini gerçek key ile değiştir.

`app.json` içinde `extra.apiUrl` ve `extra.wsUrl` değerlerini bilgisayarının LAN IP'sine değiştir (örn `http://192.168.1.10:3001`) ki gerçek telefondan test edebilesin.

```bash
npm start
```

Telefonuna **Expo Go** uygulamasını indir, QR kodu okut.

Veya emulator'da:
```bash
npm run android   # Android Studio gerekli
npm run ios       # macOS + Xcode gerekli
```

## 🧪 Test Senaryoları

1. **Web aç → Harita → 40.372100, 39.833367 koordinatlarında 8 hayvan**
2. **Bekle → rastgele bir hayvan çitten kaçar (30-60sn) → kırmızı uyarı**
3. **Kaçan hayvan otomatik geri döner → uyarı bitene kadar takip et**
4. **IMU verileri** → Sağlık sekmesinden anomali tespit edilen hayvanları gör
5. **Hayvan detay sayfası** → IMU grafiği, konum geçmişi, sağlık kayıtları
6. **Yeni hayvan ekle** → RFID tara butonu mock UID üretir
7. **Yeni sanal çit çiz** → haritada poligon/daire çiz, kaydet

## 🚢 DigitalOcean Deploy

### Seçenek A: DigitalOcean Droplet (Önerilen, $6/ay)

#### 1. Droplet oluştur
- Ubuntu 24.04 LTS
- Basic plan · Regular SSD · **2 GB RAM minimum** ($12/ay öneririm)
- SSH key ekle, oluştur

#### 2. Sunucuya SSH ile bağlan
```bash
ssh root@DROPLET_IP
```

#### 3. Docker kur
```bash
apt update && apt install -y docker.io docker-compose-v2 git
systemctl enable --now docker
```

#### 4. Projeyi çek
```bash
git clone https://github.com/YOUR_USERNAME/sheep-tracker-pro.git
cd sheep-tracker-pro
```

#### 5. Production env dosyasını oluştur
```bash
cp .env.production.example .env
nano .env
```
Değerleri doldur (Google Maps key, güçlü şifre, domain bilgisi).

#### 6. Stack'i başlat
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

#### 7. Erişim
- Web : `http://DROPLET_IP:3000`
- API : `http://DROPLET_IP:3001`

#### 8. (İsteğe bağlı) Domain + HTTPS

DNS A kaydı: `sheep.your-domain.com → DROPLET_IP`

Nginx + Certbot kurulumu:
```bash
apt install -y nginx certbot python3-certbot-nginx
nano /etc/nginx/sites-available/sheep
```

```nginx
server {
    server_name sheep.your-domain.com api.sheep.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}

server {
    server_name api.sheep.your-domain.com;
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/sheep /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d sheep.your-domain.com -d api.sheep.your-domain.com
```

#### 9. Güncelleme yapmak için
```bash
cd sheep-tracker-pro
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

### Seçenek B: DigitalOcean App Platform

- DigitalOcean Console → Apps → Create App
- GitHub repo'nu bağla
- 3 component ekle:
  - **Database**: PostgreSQL (PostGIS desteği için connection string'e `?sslmode=require` ekle, PostGIS extension'ı otomatik yüklenmez — Droplet daha kolay)
  - **Service** (Backend): Dockerfile path `backend/Dockerfile`
  - **Static Site** (Frontend): Dockerfile path `frontend/Dockerfile`
- Her component için env variable'ları gir
- Deploy

> **Not:** App Platform'un yönetilen PostgreSQL'inde PostGIS extension manuel açılamaz. Bu yüzden **Droplet seçeneği öneriliyor.**

## 📁 Proje Yapısı

```
sheep-tracker-pro/
├── docker-compose.yml              # Dev: sadece DB
├── docker-compose.prod.yml         # Prod: full stack
├── .env.production.example
│
├── backend/                        # Express + TypeScript + Prisma
│   ├── prisma/
│   │   ├── schema.prisma           # 7 model: Herd, Animal, LocationHistory,
│   │   │                           # Geofence, Alert, ImuReading, HealthRecord
│   │   ├── migrations/0_init/
│   │   └── seed.ts                 # Demo veriler (40.372100, 39.833367)
│   ├── src/
│   │   ├── index.ts                # Sunucu giriş
│   │   ├── db.ts                   # Prisma client
│   │   ├── lib/
│   │   │   ├── geofence.ts         # ⭐ PostGIS sorguları
│   │   │   ├── imu-analysis.ts     # ⭐ 6-eksen anomali tespiti
│   │   │   └── simulator.ts        # 🤖 Mock LoRa Gateway
│   │   └── routes/
│   │       ├── animals.ts          # CRUD + RFID lookup + sağlık
│   │       ├── devices.ts          # ⭐ Location + IMU ingest
│   │       ├── geofences.ts
│   │       ├── alerts.ts
│   │       └── health.ts           # Sistem istatistikleri
│   └── Dockerfile
│
├── frontend/                       # Next.js 14 App Router
│   └── src/
│       ├── app/
│       │   ├── page.tsx            # Harita
│       │   ├── animals/
│       │   │   ├── page.tsx        # Hayvan listesi
│       │   │   ├── new/page.tsx    # RFID ile yeni kayıt
│       │   │   └── [id]/page.tsx   # Profil + IMU + sağlık
│       │   ├── health/page.tsx     # Sağlık dashboard
│       │   └── geofences/page.tsx  # Çit yönetimi
│       ├── components/
│       │   ├── Map.tsx             # ⭐ Google Maps + Drawing
│       │   ├── Sidebar.tsx
│       │   ├── AlertPanel.tsx
│       │   ├── Navigation.tsx
│       │   ├── SocketBridge.tsx
│       │   └── ToastContainer.tsx
│       ├── lib/                    # api, socket, types
│       └── store/useStore.ts       # Zustand
│
└── mobile/                         # Expo React Native
    ├── app.json                    # Google Maps key buraya da gir
    └── app/
        ├── _layout.tsx
        ├── (tabs)/
        │   ├── _layout.tsx
        │   ├── index.tsx           # Harita
        │   ├── animals.tsx
        │   ├── health.tsx
        │   └── alerts.tsx
        └── animal/[id].tsx
```

## 🔌 Donanım Entegrasyonu (Gelecekte)

Backend `/api/devices/location` ve `/api/devices/imu` endpoint'leri **production-ready**. Mock simulator'ı kapatıp gerçek LoRa Gateway'i bağladığında:

```python
# Raspberry Pi LoRa Gateway örnek kodu
import requests

def on_lora_packet(data):
    requests.post(
        'https://api.your-domain.com/api/devices/location',
        json={
            'device_id': data['device_id'],
            'lat': data['lat'],
            'lng': data['lng'],
            'battery': data['battery'],
            'rssi': data['rssi']
        },
        headers={'X-Gateway-Key': 'YOUR_GATEWAY_KEY'}
    )

    if data.get('imu'):
        requests.post(
            'https://api.your-domain.com/api/devices/imu',
            json={
                'device_id': data['device_id'],
                'ax': data['imu']['ax'], 'ay': data['imu']['ay'], 'az': data['imu']['az'],
                'gx': data['imu']['gx'], 'gy': data['imu']['gy'], 'gz': data['imu']['gz']
            },
            headers={'X-Gateway-Key': 'YOUR_GATEWAY_KEY'}
        )
```

Simulator'ı kapatmak için `backend/.env`:
```
DISABLE_SIMULATOR=true
```

## 🩹 Sorun Giderme

**Backend "Cannot find module @prisma/client"**
```bash
cd backend && npx prisma generate
```

**PostGIS extension hatası**
```bash
docker exec -it sheep-tracker-db psql -U tracker -d sheep_tracker -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

**Google Maps "InvalidKeyMapError"**
- API key'in yanlış girilmiş veya Maps JavaScript API enable edilmemiş.

**Mobil "Network request failed"**
- `app.json` içinde `apiUrl` localhost olamaz. Gerçek IP gir (bilgisayarın LAN IP'si).

**`npm install` hatası (mobil, Windows)**
- Node 20+ ve npm 10+ olduğundan emin ol.

## 📝 Lisans

MIT · Eğitim amaçlı geliştirildi.
