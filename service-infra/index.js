const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'db_infra',
  user:     process.env.DB_USER     || 'sophiefly',
  password: process.env.DB_PASSWORD || 'sophiefly2025',
});

const PORT = process.env.PORT || 3004;

// ── Health global — interroge les 3 autres services ───────────────────────────
app.get('/health', async (req, res) => {
  const services = [
    { name: 'service-client', url: 'http://service-client:3001/health' },
    { name: 'service-vol',    url: 'http://service-vol:3002/health'    },
    { name: 'service-rh',     url: 'http://service-rh:3003/health'     },
  ];

  const results = await Promise.allSettled(
    services.map(async (s) => {
      try {
        const res = await fetch(s.url, { signal: AbortSignal.timeout(3000) });
        const data = await res.json();
        return { name: s.name, status: data.status, db: data.db };
      } catch {
        return { name: s.name, status: 'UNREACHABLE' };
      }
    })
  );

  // propre statut DB
  let dbStatus = 'UP';
  try { await pool.query('SELECT 1'); } catch { dbStatus = 'DOWN'; }

  res.json({
    service: 'service-infra',
    status: 'UP',
    db: `db_infra ${dbStatus === 'UP' ? '✓' : '✗'}`,
    autres_services: results.map(r => r.value || r.reason),
    timestamp: new Date().toISOString()
  });
});

// ── SERVICES STATUS ───────────────────────────────────────────────────────────
app.get('/services', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM deployments ORDER BY created_at DESC');
    res.json({
      architecture: 'microservices — Database per Service',
      services: [
        { name: 'service-client', port: 3001, db: 'db_client', endpoints: ['/clients', '/reservations', '/bagages'] },
        { name: 'service-vol',    port: 3002, db: 'db_vol',    endpoints: ['/vols', '/planning/:id', '/equipage'] },
        { name: 'service-rh',     port: 3003, db: 'db_rh',     endpoints: ['/personnel', '/salaire/:id', '/conges'] },
        { name: 'service-infra',  port: 3004, db: 'db_infra',  endpoints: ['/health', '/services', '/logs', '/deploy'] },
      ],
      derniers_deployments: result.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── LOGS ──────────────────────────────────────────────────────────────────────
app.get('/logs', async (req, res) => {
  try {
    const { service, niveau } = req.query;
    let query = 'SELECT * FROM logs_systeme';
    const params = [];
    const conditions = [];
    if (service) { conditions.push(`service = $${params.length + 1}`); params.push(service); }
    if (niveau)  { conditions.push(`niveau = $${params.length + 1}`);  params.push(niveau.toUpperCase()); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY created_at DESC LIMIT 50';
    const result = await pool.query(query, params);
    res.json({ count: result.rowCount, logs: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── DEPLOY (simulation) ───────────────────────────────────────────────────────
app.post('/deploy', async (req, res) => {
  const { service, version, deploye_par } = req.body;
  if (!service || !version) {
    return res.status(400).json({ error: 'service et version sont requis' });
  }

  // Démonstration du pattern microservices :
  // on peut déployer un seul service sans toucher aux autres
  try {
    const result = await pool.query(
      `INSERT INTO deployments (service, version, statut, deploye_par, termine_at)
       VALUES ($1, $2, 'SUCCES', $3, NOW()) RETURNING *`,
      [service, version, deploye_par || 'admin.si']
    );
    await pool.query(
      'INSERT INTO logs_systeme (service, niveau, message) VALUES ($1, $2, $3)',
      [service, 'INFO', `Déploiement ${version} effectué par ${deploye_par || 'admin.si'}`]
    );
    res.status(201).json({
      message: `✓ ${service} déployé en version ${version} sans interruption des autres services`,
      deployment: result.rows[0],
      avantage_microservices: 'Seul ce service a été redémarré — les 3 autres sont restés disponibles'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[service-infra] Démarré sur le port ${PORT}`);
  console.log(`[service-infra] Base de données : db_infra (isolée)`);
  console.log(`[service-infra] Health check global : http://localhost:${PORT}/health`);
});
