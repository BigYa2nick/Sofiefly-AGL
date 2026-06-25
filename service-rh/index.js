const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'db_rh',
  user:     process.env.DB_USER     || 'sophiefly',
  password: process.env.DB_PASSWORD || 'sophiefly2025',
});

const PORT = process.env.PORT || 3003;

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ service: 'service-rh', status: 'UP', port: PORT, db: 'db_rh ✓' });
  } catch (err) {
    res.status(500).json({ service: 'service-rh', status: 'DOWN', error: err.message });
  }
});

// ── PERSONNEL ─────────────────────────────────────────────────────────────────
app.get('/personnel', async (req, res) => {
  try {
    const { type } = req.query; // ?type=PILOTE
    let query = 'SELECT * FROM personnel WHERE actif = true';
    const params = [];
    if (type) { query += ' AND type_personnel = $1'; params.push(type.toUpperCase()); }
    query += ' ORDER BY type_personnel, nom';
    const result = await pool.query(query, params);
    res.json({ count: result.rowCount, personnel: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/personnel/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM personnel WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Personnel non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/personnel', async (req, res) => {
  const { nom, prenom, email, type_personnel, qualification } = req.body;
  if (!nom || !prenom || !email || !type_personnel) {
    return res.status(400).json({ error: 'nom, prenom, email et type_personnel sont requis' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO personnel (nom, prenom, email, type_personnel, qualification) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [nom, prenom, email, type_personnel, qualification]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── SALAIRES ──────────────────────────────────────────────────────────────────
app.get('/salaire/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.nom, p.prenom, p.type_personnel, s.*
      FROM salaires s JOIN personnel p ON s.id_personnel = p.id
      WHERE s.id_personnel = $1 ORDER BY s.mois DESC
    `, [req.params.id]);
    res.json({ count: result.rowCount, salaires: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── CONGÉS ────────────────────────────────────────────────────────────────────
app.post('/conges', async (req, res) => {
  const { id_personnel, date_debut, date_fin, motif } = req.body;
  if (!id_personnel || !date_debut || !date_fin) {
    return res.status(400).json({ error: 'id_personnel, date_debut et date_fin sont requis' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO conges (id_personnel, date_debut, date_fin, motif) VALUES ($1,$2,$3,$4) RETURNING *',
      [id_personnel, date_debut, date_fin, motif || 'CONGE_ANNUEL']
    );
    res.status(201).json({ message: 'Demande de congé enregistrée', conge: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[service-rh] Démarré sur le port ${PORT}`);
  console.log(`[service-rh] Base de données : db_rh (isolée)`);
  console.log(`[service-rh] Health check : http://localhost:${PORT}/health`);
});
