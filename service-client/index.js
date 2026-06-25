const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

// ── Connexion à db_client (base dédiée, isolée) ───────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'db_client',
  user:     process.env.DB_USER     || 'sophiefly',
  password: process.env.DB_PASSWORD || 'sophiefly2025',
});

const PORT = process.env.PORT || 3001;

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ service: 'service-client', status: 'UP', port: PORT, db: 'db_client ✓' });
  } catch (err) {
    res.status(500).json({ service: 'service-client', status: 'DOWN', error: err.message });
  }
});

// ── CLIENTS ───────────────────────────────────────────────────────────────────
app.get('/clients', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM clients ORDER BY id');
    res.json({ count: result.rowCount, clients: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/clients/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM clients WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Client non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/clients', async (req, res) => {
  const { nom, prenom, email, telephone } = req.body;
  if (!nom || !prenom || !email) {
    return res.status(400).json({ error: 'nom, prenom et email sont requis' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO clients (nom, prenom, email, telephone) VALUES ($1,$2,$3,$4) RETURNING *',
      [nom, prenom, email, telephone]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RÉSERVATIONS ──────────────────────────────────────────────────────────────
app.get('/reservations', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, c.nom, c.prenom, c.email
      FROM reservations r
      JOIN clients c ON r.id_client = c.id
      ORDER BY r.id
    `);
    res.json({
      count: result.rowCount,
      note: 'id_vol et id_agent sont des références vers service-vol et service-rh (appel API, pas jointure SQL)',
      reservations: result.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/reservations', async (req, res) => {
  const { id_client, id_vol, id_agent, prix_total } = req.body;
  if (!id_client || !id_vol || !prix_total) {
    return res.status(400).json({ error: 'id_client, id_vol et prix_total sont requis' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO reservations (id_client, id_vol, id_agent, prix_total) VALUES ($1,$2,$3,$4) RETURNING *',
      [id_client, id_vol, id_agent, prix_total]
    );
    res.status(201).json({
      reservation: result.rows[0],
      note: 'Pour obtenir les détails du vol, appeler GET service-vol:3002/vols/' + id_vol
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── BAGAGES ───────────────────────────────────────────────────────────────────
app.get('/reservations/:id/bagages', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM bagages WHERE id_reservation = $1',
      [req.params.id]
    );
    res.json({ id_reservation: req.params.id, count: result.rowCount, bagages: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Démarrage ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[service-client] Démarré sur le port ${PORT}`);
  console.log(`[service-client] Base de données : db_client (isolée)`);
  console.log(`[service-client] Health check : http://localhost:${PORT}/health`);
});
