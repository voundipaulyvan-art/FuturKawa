CREATE TABLE IF NOT EXISTS lots (
  id TEXT PRIMARY KEY,
  country_key TEXT NOT NULL CHECK (country_key IN ('brazil', 'ecuador', 'colombia')),
  country TEXT NOT NULL,
  farm TEXT NOT NULL,
  warehouse TEXT NOT NULL,
  storage_date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Conforme', 'Alerte', 'Périmé', 'Expédié')),
  quality TEXT NOT NULL,
  quantity_kg INTEGER NOT NULL CHECK (quantity_kg > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('temperature', 'humidity', 'expiration')),
  country_key TEXT NOT NULL CHECK (country_key IN ('brazil', 'ecuador', 'colombia')),
  country TEXT NOT NULL,
  lot_id TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unresolved' CHECK (status IN ('unresolved', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS measures (
  id BIGSERIAL PRIMARY KEY,
  lot_id TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL,
  temperature NUMERIC(5, 2) NOT NULL,
  humidity NUMERIC(5, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lot_id, recorded_at)
);

CREATE TABLE IF NOT EXISTS mesures_capteurs (
  id BIGSERIAL PRIMARY KEY,
  nom TEXT NOT NULL,
  valeur NUMERIC(6, 2) NOT NULL,
  "date" TIMESTAMP NOT NULL,
  UNIQUE (nom, "date")
);

CREATE INDEX IF NOT EXISTS idx_lots_country_status_storage ON lots(country_key, status, storage_date);
CREATE INDEX IF NOT EXISTS idx_alerts_status_type_country ON alerts(status, type, country_key);
CREATE INDEX IF NOT EXISTS idx_measures_lot_recorded_at ON measures(lot_id, recorded_at);
CREATE INDEX IF NOT EXISTS idx_mesures_capteurs_nom_date ON mesures_capteurs(nom, "date");

INSERT INTO lots (id, country_key, country, farm, warehouse, storage_date, status, quality, quantity_kg) VALUES
  ('FK-CO-002', 'colombia', 'Colombie', 'Sierra Nevada', 'Entrepôt Medellin', '2025-04-12', 'Périmé', 'Supremo', 2800),
  ('FK-BR-003', 'brazil', 'Brésil', 'Fazenda Aurora', 'Entrepôt Minas', '2026-01-12', 'Alerte', 'Robusta', 3200),
  ('FK-EC-001', 'ecuador', 'Équateur', 'Hacienda Loja', 'Entrepôt Quito', '2026-02-21', 'Alerte', 'Arabica SHB', 1900),
  ('FK-BR-001', 'brazil', 'Brésil', 'Fazenda Aurora', 'Entrepôt Sao Paulo', '2026-03-28', 'Conforme', 'Arabica AA', 2500),
  ('FK-BR-111', 'brazil', 'Brésil', 'Paris', 'Paris', '2026-06-12', 'Conforme', 'nescafe', 2000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO alerts (id, type, country_key, country, lot_id, message, status, created_at) VALUES
  ('ALT-BR-001', 'temperature', 'brazil', 'Brésil', 'FK-BR-001', 'Température 25.20°C hors plage acceptable [26.0°C - 32.0°C] pour le lot FK-BR-001', 'unresolved', '2026-06-12T10:03:00Z'),
  ('ALT-EC-001', 'humidity', 'ecuador', 'Équateur', 'FK-EC-001', 'Humidité 64.70% hors plage acceptable [58.0% - 62.0%] pour le lot FK-EC-001', 'unresolved', '2026-06-12T10:04:00Z'),
  ('ALT-CO-001', 'temperature', 'colombia', 'Colombie', 'FK-CO-002', 'Température 50.00°C hors plage acceptable [23.0°C - 29.0°C] pour le lot FK-CO-002', 'unresolved', '2026-06-12T10:09:00Z'),
  ('ALT-CO-002', 'expiration', 'colombia', 'Colombie', 'FK-CO-002', 'Le lot FK-CO-002 dépasse 365 jours de stockage', 'unresolved', '2026-06-12T10:10:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO measures (lot_id, recorded_at, temperature, humidity) VALUES
  ('FK-BR-001', '2026-06-08T10:00:00Z', 29.5, 55.2),
  ('FK-BR-001', '2026-06-09T10:00:00Z', 29.7, 55.3),
  ('FK-BR-001', '2026-06-10T10:00:00Z', 29.9, 55.4),
  ('FK-BR-001', '2026-06-11T10:00:00Z', 30.1, 55.5),
  ('FK-BR-001', '2026-06-12T10:00:00Z', 30.3, 55.6),
  ('FK-BR-003', '2026-06-08T10:00:00Z', 30.1, 55.4),
  ('FK-BR-003', '2026-06-09T10:00:00Z', 30.3, 55.5),
  ('FK-BR-003', '2026-06-10T10:00:00Z', 30.5, 55.6),
  ('FK-BR-003', '2026-06-11T10:00:00Z', 30.7, 55.7),
  ('FK-BR-003', '2026-06-12T10:00:00Z', 30.9, 55.8),
  ('FK-BR-111', '2026-06-08T10:00:00Z', 29.0, 55.0),
  ('FK-BR-111', '2026-06-09T10:00:00Z', 29.2, 55.1),
  ('FK-BR-111', '2026-06-10T10:00:00Z', 29.4, 55.2),
  ('FK-BR-111', '2026-06-11T10:00:00Z', 29.6, 55.3),
  ('FK-BR-111', '2026-06-12T10:00:00Z', 29.8, 55.4),
  ('FK-EC-001', '2026-06-08T10:00:00Z', 31.2, 60.5),
  ('FK-EC-001', '2026-06-09T10:00:00Z', 31.4, 60.6),
  ('FK-EC-001', '2026-06-10T10:00:00Z', 31.6, 60.7),
  ('FK-EC-001', '2026-06-11T10:00:00Z', 31.8, 60.8),
  ('FK-EC-001', '2026-06-12T10:00:00Z', 32.0, 60.9),
  ('FK-CO-002', '2026-06-08T10:00:00Z', 28.0, 80.0),
  ('FK-CO-002', '2026-06-09T10:00:00Z', 28.2, 80.1),
  ('FK-CO-002', '2026-06-10T10:00:00Z', 28.4, 80.2),
  ('FK-CO-002', '2026-06-11T10:00:00Z', 28.6, 80.3),
  ('FK-CO-002', '2026-06-12T10:00:00Z', 28.8, 80.4)
ON CONFLICT (lot_id, recorded_at) DO NOTHING;

INSERT INTO mesures_capteurs (nom, valeur, "date") VALUES
  ('dht22-t1', 26.7, '2026-06-13 15:48:50.233'),
  ('dht22-h1', 55.1, '2026-06-13 15:48:50.280'),
  ('dht22-t1', 26.7, '2026-06-13 15:48:55.565'),
  ('dht22-h1', 55.2, '2026-06-13 15:48:55.606'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:00.350'),
  ('dht22-h1', 55.3, '2026-06-13 15:49:00.403'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:05.642'),
  ('dht22-h1', 55.4, '2026-06-13 15:49:05.689'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:10.462'),
  ('dht22-h1', 55.5, '2026-06-13 15:49:10.512'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:15.226'),
  ('dht22-h1', 55.3, '2026-06-13 15:49:15.283'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:20.582'),
  ('dht22-h1', 55.4, '2026-06-13 15:49:20.631'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:25.377'),
  ('dht22-h1', 55.5, '2026-06-13 15:49:25.424'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:35.484'),
  ('dht22-h1', 55.4, '2026-06-13 15:49:35.535'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:40.281'),
  ('dht22-h1', 55.5, '2026-06-13 15:49:40.334'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:45.621'),
  ('dht22-h1', 55.5, '2026-06-13 15:49:45.670'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:50.402'),
  ('dht22-h1', 55.3, '2026-06-13 15:49:50.449'),
  ('dht22-t1', 26.7, '2026-06-13 15:49:55.163'),
  ('dht22-h1', 55.2, '2026-06-13 15:49:55.206'),
  ('dht22-t1', 26.7, '2026-06-13 15:50:00.517'),
  ('dht22-h1', 55.2, '2026-06-13 15:50:00.567'),
  ('dht22-t1', 26.7, '2026-06-13 15:50:05.278'),
  ('dht22-h1', 55.3, '2026-06-13 15:50:05.325'),
  ('dht22-t1', 26.7, '2026-06-13 15:50:11.949'),
  ('dht22-h1', 55.2, '2026-06-13 15:50:11.950'),
  ('dht22-t1', 26.7, '2026-06-13 15:50:15.427')
ON CONFLICT (nom, "date") DO NOTHING;
