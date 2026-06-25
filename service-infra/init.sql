-- ============================================================
-- db_infra — Base dédiée au service-infra (SophieFly)
-- Gestion des comptes, rôles, logs système et déploiements
-- ============================================================

CREATE TABLE IF NOT EXISTS comptes (
  id          SERIAL PRIMARY KEY,
  username    VARCHAR(50) UNIQUE NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  role        VARCHAR(30) NOT NULL, -- ADMIN, OPERATEUR, READONLY
  actif       BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMP DEFAULT NOW(),
  last_login  TIMESTAMP
);

CREATE TABLE IF NOT EXISTS logs_systeme (
  id          SERIAL PRIMARY KEY,
  service     VARCHAR(30) NOT NULL,
  niveau      VARCHAR(10) NOT NULL, -- INFO, WARN, ERROR
  message     TEXT NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS deployments (
  id          SERIAL PRIMARY KEY,
  service     VARCHAR(30) NOT NULL,
  version     VARCHAR(20) NOT NULL,
  statut      VARCHAR(20) DEFAULT 'EN_COURS', -- EN_COURS, SUCCES, ECHEC
  deploye_par VARCHAR(50),
  created_at  TIMESTAMP DEFAULT NOW(),
  termine_at  TIMESTAMP
);

-- ── Données de test ──────────────────────────────────────────
INSERT INTO comptes (username, email, role) VALUES
  ('admin.si',   'admin@sophiefly.ci',   'ADMIN'),
  ('ops.vol',    'ops@sophiefly.ci',     'OPERATEUR'),
  ('monitoring', 'monitor@sophiefly.ci', 'READONLY');

INSERT INTO logs_systeme (service, niveau, message) VALUES
  ('service-client', 'INFO',  'Service démarré sur le port 3001'),
  ('service-vol',    'INFO',  'Service démarré sur le port 3002'),
  ('service-rh',     'INFO',  'Service démarré sur le port 3003'),
  ('service-infra',  'INFO',  'Service démarré sur le port 3004'),
  ('service-client', 'INFO',  'POST /reservations — réservation #4 créée'),
  ('service-vol',    'WARN',  'Vol SF104 — statut RETARDE mis à jour'),
  ('service-rh',     'INFO',  'Paie 2025-06 validée pour 5 membres du personnel');

INSERT INTO deployments (service, version, statut, deploye_par, termine_at) VALUES
  ('service-client', 'v1.0.0', 'SUCCES', 'admin.si', NOW() - INTERVAL '2 days'),
  ('service-vol',    'v1.0.0', 'SUCCES', 'admin.si', NOW() - INTERVAL '2 days'),
  ('service-rh',     'v1.0.0', 'SUCCES', 'admin.si', NOW() - INTERVAL '2 days'),
  ('service-infra',  'v1.0.0', 'SUCCES', 'admin.si', NOW() - INTERVAL '2 days');
