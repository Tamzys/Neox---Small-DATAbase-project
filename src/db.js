const sql = require('mssql');
const net = require('net');
const { execSync } = require('child_process');

const CONNECT_TIMEOUT = 10000;

function ensureLocalDbRunning() {
  try {
    const out = execSync('sqllocaldb info MSSQLLocalDB', {
      encoding: 'utf8',
      timeout: 5000,
    });
    if (out.includes('State:              Stopped')) {
      console.log('LocalDB is stopped. Starting it...');
      execSync('sqllocaldb start MSSQLLocalDB', { encoding: 'utf8', timeout: 15000 });
    }
  } catch (_) {
    /* If info fails, try starting directly */
    try {
      execSync('sqllocaldb start MSSQLLocalDB', { encoding: 'utf8', timeout: 15000 });
    } catch (e) {
      throw new Error('Could not start LocalDB: ' + e.message);
    }
  }
}

function getPipeName() {
  try {
    const out = execSync('sqllocaldb info MSSQLLocalDB', {
      encoding: 'utf8',
      timeout: 5000,
    });
    const match = out.match(/Instance pipe name:\s+(.+)/);
    if (!match) throw new Error('Could not find LocalDB pipe name');
    return match[1].replace(/^np:/, '');
  } catch (err) {
    throw new Error('LocalDB not available: ' + err.message);
  }
}

const poolConfig = {
  server: 'localhost',
  database: 'ModernSiteDB',
  options: {
    trustServerCertificate: true,
    encrypt: false,
    connectTimeout: CONNECT_TIMEOUT,
    connector: () => {
      const pipeName = getPipeName();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          socket.destroy();
          reject(new Error('Socket connection timeout'));
        }, CONNECT_TIMEOUT);
        const socket = net.createConnection({ path: pipeName }, () => {
          clearTimeout(timer);
          resolve(socket);
        });
        socket.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    },
  },
  pool: {
    max: 5,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool = null;

async function getPool() {
  if (!pool) {
    ensureLocalDbRunning();
    pool = await sql.connect(poolConfig);
  }
  return pool;
}

async function closePool() {
  if (pool) {
    try {
      await pool.close();
    } catch (_) { /* ignore */ }
    pool = null;
  }
}

module.exports = { sql, getPool, closePool };
