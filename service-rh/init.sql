-- ============================================================
-- db_rh — Base dédiée au service-rh (SophieFly)
-- Les pilotes, agents sol, maintenance et admins SI sont
-- désormais séparés via le champ "type_personnel"
-- ============================================================

CREATE TABLE IF NOT EXISTS personnel (
  id              SERIAL PRIMARY KEY,
  nom             VARCHAR(100) NOT NULL,
  prenom          VARCHAR(100) NOT NULL,
  email           VARCHAR(150) UNIQUE NOT NULL,
  type_personnel  VARCHAR(30) NOT NULL, -- PILOTE, AGENT_SOL, MAINTENANCE, ADMIN_SI, HOTESSE
  qualification   VARCHAR(100),
  date_embauche   DATE DEFAULT CURRENT_DATE,
  actif           BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS salaires (
  id            SERIAL PRIMARY KEY,
  id_personnel  INTEGER REFERENCES personnel(id),
  mois          VARCHAR(7) NOT NULL, -- format YYYY-MM
  montant_base  DECIMAL(12,2) NOT NULL,
  primes        DECIMAL(12,2) DEFAULT 0,
  net_a_payer   DECIMAL(12,2),
  statut_paie   VARCHAR(20) DEFAULT 'EN_ATTENTE'
);

CREATE TABLE IF NOT EXISTS conges (
  id            SERIAL PRIMARY KEY,
  id_personnel  INTEGER REFERENCES personnel(id),
  date_debut    DATE NOT NULL,
  date_fin      DATE NOT NULL,
  motif         VARCHAR(50) DEFAULT 'CONGE_ANNUEL',
  statut        VARCHAR(20) DEFAULT 'EN_ATTENTE'
);

-- ── Données de test ──────────────────────────────────────────
INSERT INTO personnel (nom, prenom, email, type_personnel, qualification) VALUES
  ('Bamba',    'Kofi',    'k.bamba@sophiefly.ci',    'PILOTE',       'ATPL — Boeing 737, A320'),
  ('Coulibaly','Ibrahim', 'i.coulibaly@sophiefly.ci','PILOTE',       'ATPL — A320'),
  ('Yao',      'Eric',    'e.yao@sophiefly.ci',      'PILOTE',       'CPL — A220'),
  ('Diallo',   'Fatoumata','f.diallo@sophiefly.ci',  'PILOTE',       'ATPL — Boeing 737'),
  ('Konan',    'Marie',   'm.konan@sophiefly.ci',    'HOTESSE',      'Certificat sécurité cabine'),
  ('Sanogo',   'Adama',   'a.sanogo@sophiefly.ci',   'AGENT_SOL',    'Habilitation piste'),
  ('Touré',    'Seydou',  's.toure@sophiefly.ci',    'MAINTENANCE',  'Licence PART-66 Catégorie B1'),
  ('Assi',     'René',    'r.assi@sophiefly.ci',     'ADMIN_SI',     'Admin systèmes Linux/Docker'),
  ('Gbané',    'Juliette','j.gbane@sophiefly.ci',    'AGENT_SOL',    'Agent réservation certifié'),
  ('Ouédraogo','Parfait', 'p.ouedraogo@sophiefly.ci','MAINTENANCE',  'Licence PART-66 Catégorie A');

INSERT INTO salaires (id_personnel, mois, montant_base, primes, net_a_payer, statut_paie) VALUES
  (1, '2025-06', 850000,  120000, 940000, 'PAYE'),
  (2, '2025-06', 780000,   80000, 832000, 'PAYE'),
  (3, '2025-06', 650000,   50000, 686000, 'PAYE'),
  (5, '2025-06', 320000,   20000, 328000, 'PAYE'),
  (6, '2025-06', 280000,       0, 280000, 'EN_ATTENTE');

INSERT INTO conges (id_personnel, date_debut, date_fin, motif, statut) VALUES
  (3, '2025-08-01', '2025-08-15', 'CONGE_ANNUEL', 'APPROUVE'),
  (5, '2025-07-20', '2025-07-27', 'CONGE_ANNUEL', 'EN_ATTENTE');
