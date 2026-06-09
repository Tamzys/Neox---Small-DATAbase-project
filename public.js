const ngrok = require('ngrok');
const { spawn } = require('child_process');

const PORT = process.env.PORT || 3000;

const server = spawn('node', ['server.js'], {
  stdio: 'inherit',
  cwd: __dirname,
  env: { ...process.env, PORT: String(PORT) },
});

server.on('error', (err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

setTimeout(async () => {
  try {
    const url = await ngrok.connect({
      addr: PORT,
      region: 'us',
    });
    console.log('\n=================================');
    console.log('  PUBLIC URL: ' + url);
    console.log('  Share this with anyone!');
    console.log('=================================\n');
  } catch (err) {
    console.error('ngrok error:', err.message);
    console.log('Server still running at http://localhost:' + PORT);
  }
}, 3000);

process.on('SIGINT', () => {
  server.kill();
  ngrok.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  server.kill();
  ngrok.kill();
  process.exit(0);
});
