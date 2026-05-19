-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- herds
CREATE TABLE "herds" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "herds_pkey" PRIMARY KEY ("id")
);

-- animals
CREATE TABLE "animals" (
    "id" TEXT NOT NULL,
    "herd_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,
    "rfid_uid" TEXT,
    "device_id" TEXT,
    "species" TEXT,
    "breed" TEXT,
    "gender" TEXT,
    "birth_date" DATE,
    "weight_kg" DOUBLE PRECISION,
    "color" TEXT,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "last_lat" DOUBLE PRECISION,
    "last_lng" DOUBLE PRECISION,
    "last_seen_at" TIMESTAMP(3),
    "battery_level" INTEGER NOT NULL DEFAULT 100,
    "inside_geofence" BOOLEAN NOT NULL DEFAULT true,
    "health_status" TEXT NOT NULL DEFAULT 'healthy',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "animals_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "animals" ADD COLUMN "last_location" GEOGRAPHY(POINT, 4326);
CREATE INDEX "idx_animals_last_location" ON "animals" USING GIST ("last_location");

CREATE OR REPLACE FUNCTION sync_animal_location()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.last_lat IS NOT NULL AND NEW.last_lng IS NOT NULL THEN
    NEW.last_location := ST_SetSRID(ST_MakePoint(NEW.last_lng, NEW.last_lat), 4326)::geography;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_animal_location
BEFORE INSERT OR UPDATE OF last_lat, last_lng ON "animals"
FOR EACH ROW EXECUTE FUNCTION sync_animal_location();

-- location_history
CREATE TABLE "location_history" (
    "id" BIGSERIAL NOT NULL,
    "animal_id" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracy_m" DOUBLE PRECISION,
    "battery_level" INTEGER,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "location_history_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "location_history" ADD COLUMN "location" GEOGRAPHY(POINT, 4326);
CREATE INDEX "idx_loc_history_location" ON "location_history" USING GIST ("location");

CREATE OR REPLACE FUNCTION sync_location_history()
RETURNS TRIGGER AS $$
BEGIN
  NEW.location := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_loc_history
BEFORE INSERT OR UPDATE OF lat, lng ON "location_history"
FOR EACH ROW EXECUTE FUNCTION sync_location_history();

-- geofences
CREATE TABLE "geofences" (
    "id" TEXT NOT NULL,
    "herd_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fence_type" TEXT NOT NULL,
    "geometry_json" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#C8102E',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "alert_on_exit" BOOLEAN NOT NULL DEFAULT true,
    "alert_on_enter" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "geofences_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "geofences" ADD COLUMN "area" GEOGRAPHY(POLYGON, 4326);
CREATE INDEX "idx_geofences_area" ON "geofences" USING GIST ("area");

-- alerts
CREATE TABLE "alerts" (
    "id" SERIAL NOT NULL,
    "animal_id" TEXT,
    "geofence_id" TEXT,
    "alert_type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'warning',
    "message" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "is_resolved" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- device_logs
CREATE TABLE "device_logs" (
    "id" BIGSERIAL NOT NULL,
    "device_id" TEXT NOT NULL,
    "animal_id" TEXT,
    "battery_level" INTEGER,
    "rssi" INTEGER,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "device_logs_pkey" PRIMARY KEY ("id")
);

-- imu_readings
CREATE TABLE "imu_readings" (
    "id" BIGSERIAL NOT NULL,
    "animal_id" TEXT NOT NULL,
    "accel_x" DOUBLE PRECISION NOT NULL,
    "accel_y" DOUBLE PRECISION NOT NULL,
    "accel_z" DOUBLE PRECISION NOT NULL,
    "accel_magnitude" DOUBLE PRECISION NOT NULL,
    "gyro_x" DOUBLE PRECISION NOT NULL,
    "gyro_y" DOUBLE PRECISION NOT NULL,
    "gyro_z" DOUBLE PRECISION NOT NULL,
    "gyro_magnitude" DOUBLE PRECISION NOT NULL,
    "activity" TEXT,
    "is_anomaly" BOOLEAN NOT NULL DEFAULT false,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "imu_readings_pkey" PRIMARY KEY ("id")
);

-- health_records
CREATE TABLE "health_records" (
    "id" TEXT NOT NULL,
    "animal_id" TEXT NOT NULL,
    "record_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "vet_name" TEXT,
    "medication" TEXT,
    "cost" DOUBLE PRECISION,
    "next_due_date" DATE,
    "recorded_at" DATE NOT NULL DEFAULT CURRENT_DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "health_records_pkey" PRIMARY KEY ("id")
);

-- Unique indexes
CREATE UNIQUE INDEX "animals_tag_id_key" ON "animals"("tag_id");
CREATE UNIQUE INDEX "animals_rfid_uid_key" ON "animals"("rfid_uid");
CREATE UNIQUE INDEX "animals_device_id_key" ON "animals"("device_id");

-- Indexes
CREATE INDEX "location_history_animal_id_recorded_at_idx" ON "location_history"("animal_id", "recorded_at" DESC);
CREATE INDEX "alerts_is_read_created_at_idx" ON "alerts"("is_read", "created_at" DESC);
CREATE INDEX "imu_readings_animal_id_recorded_at_idx" ON "imu_readings"("animal_id", "recorded_at" DESC);
CREATE INDEX "health_records_animal_id_recorded_at_idx" ON "health_records"("animal_id", "recorded_at" DESC);

-- Foreign keys
ALTER TABLE "animals" ADD CONSTRAINT "animals_herd_id_fkey"
  FOREIGN KEY ("herd_id") REFERENCES "herds"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "location_history" ADD CONSTRAINT "location_history_animal_id_fkey"
  FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "geofences" ADD CONSTRAINT "geofences_herd_id_fkey"
  FOREIGN KEY ("herd_id") REFERENCES "herds"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_animal_id_fkey"
  FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_geofence_id_fkey"
  FOREIGN KEY ("geofence_id") REFERENCES "geofences"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "device_logs" ADD CONSTRAINT "device_logs_animal_id_fkey"
  FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "imu_readings" ADD CONSTRAINT "imu_readings_animal_id_fkey"
  FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "health_records" ADD CONSTRAINT "health_records_animal_id_fkey"
  FOREIGN KEY ("animal_id") REFERENCES "animals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
