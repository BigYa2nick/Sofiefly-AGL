-- ============================================================
-- db_client — Base dédiée au service-client (SophieFly)
-- Aucune clé étrangère vers les autres bases
-- ============================================================

CREATE TABLE IF NOT EXISTS clients (
  id          SERIAL PRIMARY KEY,
  nom         VARCHAR(100) NOT NULL,
  prenom      VARCHAR(100) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  telephone   VARCHAR(20),
  points_fidelite INTEGER DEFAULT 0,
  niveau_fidelite VARCHAR(20) DEFAULT 'BRONZE',
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservations (
  id            SERIAL PRIMARY KEY,
  id_client     INTEGER REFERENCES clients(id),
  id_vol        INTEGER NOT NULL,  -- référence service-vol via API, pas FK SQL
  id_agent      INTEGER,           -- référence service-rh via API, pas FK SQL
  statut        VARCHAR(20) DEFAULT 'CONFIRMEE',
  prix_total    DECIMAL(10,2),
  date_achat    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bagages (
  id              SERIAL PRIMARY KEY,
  id_reservation  INTEGER REFERENCES reservations(id),
  poids_kg        DECIMAL(5,2),
  type_bagage     VARCHAR(20) DEFAULT 'CABINE',
  etiquette_code  VARCHAR(20) UNIQUE
);

-- ── Données de test ──────────────────────────────────────────
INSERT INTO clients (nom, prenom, email, telephone, points_fidelite, niveau_fidelite) VALUES
  ('Kouassi',  'Jean',    'jean.kouassi@gmail.com',   '+225 07 01 02 03', 1200, 'SILVER'),
  ('Diabaté',  'Aminata', 'aminata.d@yahoo.fr',       '+225 05 44 55 66', 3500, 'GOLD'),
  ('Traoré',   'Moussa',  'moussa.traore@outlook.com','+225 01 22 33 44',  200, 'BRONZE'),
  ('N''Guessan','Sophie', 'sophie.ng@sophiefly.ci',   '+225 07 88 99 10', 8900, 'PLATINUM');

INSERT INTO reservations (id_client, id_vol, id_agent, statut, prix_total) VALUES
  (1, 101, 12, 'CONFIRMEE',  85000.00),
  (2, 102, 12, 'CONFIRMEE', 120000.00),
  (3, 101, 15, 'ANNULEE',    85000.00),
  (4, 103,  8, 'CONFIRMEE', 250000.00);

INSERT INTO bagages (id_reservation, poids_kg, type_bagage, etiquette_code) VALUES
  (1, 7.5,  'CABINE',    'SF-CBN-00101'),
  (1, 22.0, 'SOUTE',     'SF-STE-00102'),
  (2, 8.0,  'CABINE',    'SF-CBN-00201'),
  (4, 23.5, 'SOUTE',     'SF-STE-00401'),
  (4, 5.0,  'CABINE',    'SF-CBN-00402');
