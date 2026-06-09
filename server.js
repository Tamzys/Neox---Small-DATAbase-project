const express = require('express');
const path = require('path');
const scoresRouter = require('./src/scores');
const { closePool } = require('./src/db');
const { networkInterfaces } = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/scores', scoresRouter);

app.get('/leaderboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'leaderboard.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function getLanIp() {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${PORT}`);
  const lanIp = getLanIp();
  if (lanIp) {
    console.log(`LAN: http://${lanIp}:${PORT}`);
  }
});

process.on('SIGINT', async () => {
  await closePool();
  server.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closePool();
  server.close();
  process.exit(0);
});
