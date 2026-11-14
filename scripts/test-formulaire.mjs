// Test technique isolé du formulaire : lance le simulateur Apps Script et le serveur de développement
// pointé dessus (port 4322). Ouvrir ensuite http://localhost:4322/demande/
import { spawn } from 'node:child_process';

const options = { stdio: 'inherit', shell: process.platform === 'win32' };
const simulateur = spawn('node', ['scripts/mock-apps-script.mjs'], options);
const dev = spawn('npx', ['astro', 'dev', '--port', '4322'], {
  ...options,
  env: { ...process.env, PUBLIC_FORM_ENDPOINT: 'http://127.0.0.1:8787/exec', PUBLIC_STAGE: 'local' },
});
const arreter = () => {
  simulateur.kill();
  dev.kill();
  process.exit(0);
};
process.on('SIGINT', arreter);
process.on('SIGTERM', arreter);
