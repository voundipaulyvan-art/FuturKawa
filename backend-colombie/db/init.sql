-- ============================================================
-- FutureKawa – init.sql
-- Base de données PostgreSQL – Backend Équateur
-- ============================================================

-- Table : exploitations
CREATE TABLE IF NOT EXISTS exploitations (
  id          SERIAL PRIMARY KEY,
  nom         VARCHAR(100) NOT NULL,
  pays        VARCHAR(50)  NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table : entrepots
CREATE TABLE IF NOT EXISTS entrepots (
  id               SERIAL PRIMARY KEY,
  nom              VARCHAR(100) NOT NULL,
  localisation     VARCHAR(150),
  exploitation_id  INT NOT NULL REFERENCES exploitations(id) ON DELETE CASCADE,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table : lots
CREATE TABLE IF NOT EXISTS lots (
  id               SERIAL PRIMARY KEY,
  id_unique        VARCHAR(50) UNIQUE NOT NULL,
  pays             VARCHAR(50)  NOT NULL,
  exploitation_id  INT NOT NULL REFERENCES exploitations(id),
  entrepot_id      INT NOT NULL REFERENCES entrepots(id),
  date_stockage    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  statut           VARCHAR(20) NOT NULL DEFAULT 'conforme'
                   CHECK (statut IN ('conforme', 'en_alerte', 'perime')),
  qualite          VARCHAR(100),
  quantite_kg      INT DEFAULT 0,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table : mesures (relevés IoT)
CREATE TABLE IF NOT EXISTS mesures (
  id           SERIAL PRIMARY KEY,
  entrepot_id  INT NOT NULL REFERENCES entrepots(id),
  lot_id       INT REFERENCES lots(id),
  temperature  FLOAT NOT NULL,
  humidite     FLOAT NOT NULL,
  date_mesure  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table : alertes
CREATE TABLE IF NOT EXISTS alertes (
  id            SERIAL PRIMARY KEY,
  type          VARCHAR(20) NOT NULL 
                CHECK (type IN ('qualite', 'peremption')),
  message       TEXT NOT NULL,
  niveau        VARCHAR(10) NOT NULL DEFAULT 'warning' 
                CHECK (niveau IN ('warning', 'critical')),
  statut        VARCHAR(20) NOT NULL DEFAULT 'ouverte' 
                CHECK (statut IN ('ouverte', 'resolue')),
  lot_id        INT REFERENCES lots(id),
  entrepot_id   INT REFERENCES entrepots(id),
  email_envoye  BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at   TIMESTAMP
);

-- ============================================================
-- Index pour optimiser les requêtes
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_lots_statut        ON lots(statut);
CREATE INDEX IF NOT EXISTS idx_lots_date_stockage ON lots(date_stockage);
CREATE INDEX IF NOT EXISTS idx_mesures_entrepot   ON mesures(entrepot_id);
CREATE INDEX IF NOT EXISTS idx_mesures_date       ON mesures(date_mesure);
CREATE INDEX IF NOT EXISTS idx_alertes_statut     ON alertes(statut);

-- ============================================================
-- Données de test initiales – Colombie
-- ============================================================
INSERT INTO exploitations (nom, pays) VALUES
  ('Exploitation Antioquia', 'Colombie'),
  ('Exploitation Huila',     'Colombie')
ON CONFLICT DO NOTHING;

INSERT INTO entrepots (nom, localisation, exploitation_id) VALUES
  ('Entrepôt Medellin',  'Medellin',  1),
  ('Entrepôt Neiva',     'Neiva',     2)
ON CONFLICT DO NOTHING;

INSERT INTO lots (id_unique, pays, exploitation_id, entrepot_id, date_stockage, statut) VALUES
  ('LOT-CO-2024-001', 'Colombie', 1, 1, NOW() - INTERVAL '10 days',  'conforme'),
  ('LOT-CO-2024-002', 'Colombie', 1, 1, NOW() - INTERVAL '30 days',  'conforme'),
  ('LOT-CO-2023-099', 'Colombie', 2, 2, NOW() - INTERVAL '370 days', 'perime'),
  ('LOT-CO-2024-003', 'Colombie', 2, 2, NOW() - INTERVAL '5 days',   'en_alerte')
ON CONFLICT DO NOTHING;