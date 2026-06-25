-- ============================================================
-- db_vol — Base dédiée au service-vol (SophieFly)
-- Aucune clé étrangère vers les autres bases
-- ============================================================

CREATE TABLE IF NOT EXISTS avions (
  id          SERIAL PRIMARY KEY,
  modele      VARCHAR(50) NOT NULL,
  capacite    INTEGER NOT NULL,
  immatriculation VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS vols (
  id              SERIAL PRIMARY KEY,
  numero_vol      VARCHAR(10) UNIQUE NOT NULL,
  id_avion        INTEGER REFERENCES avions(id),
  aeroport_depart VARCHAR(10) NOT NULL,
  aeroport_arrivee VARCHAR(10) NOT NULL,
  heure_depart    TIMESTAMP NOT NULL,
  heure_arrivee   TIMESTAMP NOT NULL,
  statut          VARCHAR(20) DEFAULT 'PROGRAMME',
  prix_base       DECIMAL(10,2)
);

CREATE TABLE IF NOT EXISTS equipages_vol (
  id           SERIAL PRIMARY KEY,
  id_vol       INTEGER REFERENCES vols(id),
  id_personnel INTEGER NOT NULL, -- référence service-rh via API, pas FK SQL
  role         VARCHAR(30) NOT NULL -- PILOTE, COPILOTE, HOTESSE, STEWARD
);

-- ── Données de test ──────────────────────────────────────────
INSERT INTO avions (modele, capacite, immatriculation) VALUES
  ('Airbus A320',   180, 'SF-A320-01'),
  ('Boeing 737',    162, 'SF-B737-02'),
  ('Airbus A220',   130, 'SF-A220-03');

INSERT INTO vols (numero_vol, id_avion, aeroport_depart, aeroport_arrivee, heure_depart, heure_arrivee, statut, prix_base) VALUES
  ('SF101', 1, 'ABJ', 'CDG', '2025-07-15 08:00', '2025-07-15 19:30', 'PROGRAMME',  85000.00),
  ('SF102', 2, 'ABJ', 'CMN', '2025-07-16 10:00', '2025-07-16 15:00', 'PROGRAMME', 120000.00),
  ('SF103', 1, 'CDG', 'ABJ', '2025-07-20 14:00', '2025-07-21 01:00', 'PROGRAMME', 250000.00),
  ('SF104', 3, 'ABJ', 'LOS', '2025-07-18 07:00', '2025-07-18 08:30', 'RETARDE',   45000.00);

INSERT INTO equipages_vol (id_vol, id_personnel, role) VALUES
  (1, 1, 'PILOTE'),    (1, 2, 'COPILOTE'), (1, 5, 'HOTESSE'),
  (2, 3, 'PILOTE'),    (2, 4, 'COPILOTE'),
  (3, 1, 'PILOTE'),    (3, 2, 'COPILOTE'),
  (4, 3, 'PILOTE');
