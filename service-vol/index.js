const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'db_vol',
  user:     process.env.DB_USER     || 'sophiefly',
  password: process.env.DB_PASSWORD || 'sophiefly2025',
});

const PORT = process.env.PORT || 3002;

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ service: 'service-vol', status: 'UP', port: PORT, db: 'db_vol ✓' });
  } catch (err) {
    res.status(500).json({ service: 'service-vol', status: 'DOWN', error: err.message });
  }
});

// ── VOLS ──────────────────────────────────────────────────────────────────────
app.get('/vols', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*, a.modele, a.capacite, a.immatriculation
      FROM vols v JOIN avions a ON v.id_avion = a.id
      ORDER BY v.heure_depart
    `);
    res.json({ count: result.rowCount, vols: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/vols/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.*, a.modele, a.capacite, a.immatriculation
      FROM vols v JOIN avions a ON v.id_avion = a.id
      WHERE v.id = $1
    `, [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Vol non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/vols', async (req, res) => {
  const { numero_vol, id_avion, aeroport_depart, aeroport_arrivee, heure_depart, heure_arrivee, prix_base } = req.body;
  if (!numero_vol || !id_avion || !aeroport_depart || !aeroport_arrivee) {
    return res.status(400).json({ error: 'Champs obligatoires manquants' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO vols (numero_vol, id_avion, aeroport_depart, aeroport_arrivee, heure_depart, heure_arrivee, prix_base)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [numero_vol, id_avion, aeroport_depart, aeroport_arrivee, heure_depart, heure_arrivee, prix_base]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── PLANNING PILOTE ───────────────────────────────────────────────────────────
app.get('/planning/:id_pilote', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT v.numero_vol, v.aeroport_depart, v.aeroport_arrivee,
             v.heure_depart, v.heure_arrivee, v.statut, e.role
      FROM equipages_vol e
      JOIN vols v ON e.id_vol = v.id
      WHERE e.id_personnel = $1
      ORDER BY v.heure_depart
    `, [req.params.id_pilote]);
    res.json({
      id_personnel: req.params.id_pilote,
      note: 'Pour les infos du personnel, appeler GET service-rh:3003/personnel/' + req.params.id_pilote,
      count: result.rowCount,
      planning: result.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── ÉQUIPAGE ──────────────────────────────────────────────────────────────────
app.post('/vols/:id/equipage', async (req, res) => {
  const { id_personnel, role } = req.body;
  if (!id_personnel || !role) {
    return res.status(400).json({ error: 'id_personnel et role sont requis' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO equipages_vol (id_vol, id_personnel, role) VALUES ($1,$2,$3) RETURNING *',
      [req.params.id, id_personnel, role]
    );
    res.status(201).json({
      equipage: result.rows[0],
      note: 'id_personnel est une référence vers service-rh — pas de jointure SQL directe'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[service-vol] Démarré sur le port ${PORT}`);
  console.log(`[service-vol] Base de données : db_vol (isolée)`);
  console.log(`[service-vol] Health check : http://localhost:${PORT}/health`);
});
