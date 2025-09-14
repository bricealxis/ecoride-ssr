const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || undefined,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

// Test de connexion au démarrage
(async () => {
  try {
    const c = await pool.getConnection();
    await c.ping();
    console.log('[MySQL] OK ->', (process.env.DB_HOST||'127.0.0.1')+':'+(process.env.DB_PORT||3306));
    c.release();
  } catch (err) {
    console.error('[MySQL] FAIL:', err.message);
  }
})();

module.exports = { pool };
