// Contrôle des pages dans un vrai navigateur (Chrome ou Edge installé, mode headless), sans dépendance :
// pilotage par le protocole DevTools (WebSocket natif de Node).
// Pour chaque page et chaque largeur : titre, description, erreurs de console, ressources en erreur (4xx/5xx),
// débordement horizontal. Captures pleine page dans docs/captures/ (option --captures).
//
// Usage : npm run build && npm run preview   (dans un terminal)
//         node scripts/controle-pages.mjs [--base=http://localhost:4321] [--captures]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const arg = (nom, defaut) => process.argv.find((a) => a.startsWith(`--${nom}=`))?.split('=')[1] ?? defaut;
const BASE = arg('base', 'http://localhost:4321');
const CAPTURES = process.argv.includes('--captures');
const SANS_JS = process.argv.includes('--sans-js'); // lecture sans JavaScript
const LARGEURS = process.argv.includes('--sans-js') ? [390, 1280] : [390, 768, 1280, 1440];
const PAGES = [
  '/',
  '/apercu-accueil/a/',
  '/apercu-accueil/b/',
  '/prestations/',
  '/realisations/',
  '/realisations/maison-adaptation-gablok/',
  '/realisations/reseaux-sous-dallage/',
  '/realisations/batiment-s-maquette-revit/',
  '/realisations/plans-de-coffrage/',
  '/expertise-methode/',
  '/demande/',
  '/demande/?prestation=2d',
  '/demande/merci/?ref=ENB-D-2026-001',
  '/mentions-legales/',
  '/confidentialite/',
  '/page-inexistante/',
];
// Captures demandées : accueil A, accueil B, Prestations, une fiche projet, Demande ; mobile et bureau.
const A_CAPTURER = {
  '/apercu-accueil/a/': 'accueil-A',
  '/apercu-accueil/b/': 'accueil-B',
  '/prestations/': 'prestations',
  '/realisations/batiment-s-maquette-revit/': 'fiche-projet',
  '/demande/': 'demande',
};

const navigateurs = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const executable = process.env.CHROME_PATH || navigateurs.find((n) => existsSync(n));
if (!executable) {
  console.error('Aucun navigateur Chrome ou Edge trouvé. Indiquez son chemin dans CHROME_PATH.');
  process.exit(1);
}

const profil = mkdtempSync(join(tmpdir(), 'enb-controle-'));
const port = 9333;
const nav = spawn(executable, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function cible() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {
      /* navigateur pas encore prêt */
    }
    await pause(200);
  }
  throw new Error('Le navigateur ne répond pas sur le port de débogage.');
}

function session(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const attentes = new Map();
  const ecouteurs = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && attentes.has(msg.id)) {
      const { resoudre, rejeter } = attentes.get(msg.id);
      attentes.delete(msg.id);
      msg.error ? rejeter(new Error(msg.error.message)) : resoudre(msg.result);
    } else if (msg.method) ecouteurs.forEach((f) => f(msg));
  };
  return new Promise((ouvert) => {
    ws.onopen = () =>
      ouvert({
        envoyer: (method, params = {}) =>
          new Promise((resoudre, rejeter) => {
            attentes.set(++id, { resoudre, rejeter });
            ws.send(JSON.stringify({ id, method, params }));
          }),
        ecouter: (f) => ecouteurs.push(f),
        fermer: () => ws.close(),
      });
  });
}

const rapport = [];
try {
  const s = await session(await cible());
  let erreurs = [];
  let chargee = null;
  s.ecouter((m) => {
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erreurs.push(`console : ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown') erreurs.push(`exception : ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
    // La page inexistante renvoie un 404 volontairement (test de la page 404) : ce n'est pas une erreur.
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !String(m.params.entry.url ?? '').includes('page-inexistante')) erreurs.push(`journal : ${m.params.entry.text} ${m.params.entry.url ?? ''}`);
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.includes('page-inexistante'))
      erreurs.push(`ressource ${m.params.response.status} : ${m.params.response.url}`);
    if (m.method === 'Network.loadingFailed' && !m.params.canceled) erreurs.push(`échec réseau : ${m.params.errorText}`);
    if (m.method === 'Page.loadEventFired' && chargee) chargee();
  });
  for (const domaine of ['Page', 'Runtime', 'Log', 'Network']) await s.envoyer(`${domaine}.enable`);
  if (SANS_JS) await s.envoyer('Emulation.setScriptExecutionDisabled', { value: true });

  if (CAPTURES) mkdirSync(join(racine, 'docs', 'captures'), { recursive: true });

  for (const chemin of PAGES) {
    for (const largeur of LARGEURS) {
      erreurs = [];
      const mobile = largeur < 768;
      await s.envoyer('Emulation.setDeviceMetricsOverride', { width: largeur, height: 900, deviceScaleFactor: 1, mobile });
      await s.envoyer('Emulation.setTouchEmulationEnabled', { enabled: mobile });
      const fin = new Promise((r) => (chargee = r));
      await s.envoyer('Page.navigate', { url: BASE + chemin });
      await Promise.race([fin, pause(10000)]);
      // Faire défiler pour déclencher le chargement des images différées
      await s.envoyer('Runtime.evaluate', { expression: 'window.scrollTo(0, document.body.scrollHeight)' });
      await pause(400);
      await s.envoyer('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' });
      await pause(500);
      const { result } = await s.envoyer('Runtime.evaluate', {
        returnByValue: true,
        expression: `({
          titre: document.title,
          description: document.querySelector('meta[name=description]')?.content ?? '',
          h1: document.querySelectorAll('h1').length,
          debordement: document.documentElement.scrollWidth - window.innerWidth,
          hauteur: document.documentElement.scrollHeight,
          imagesSansAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
          texte: (document.querySelector('main')?.innerText ?? '').length,
          imagesCassees: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').length
        })`,
      });
      const v = result.value;
      const ligne = { chemin, largeur, ...v, erreurs: [...new Set(erreurs)] };
      rapport.push(ligne);
      const etat = ligne.erreurs.length || v.debordement > 0 || !v.titre || !v.description || v.imagesSansAlt || v.imagesCassees || v.h1 !== 1 ? 'À VÉRIFIER' : 'OK';
      if (SANS_JS && v.texte < 150) ligne.erreurs.push(`sans JavaScript : contenu principal trop court (${v.texte} caractères)`);
      console.log(`${etat.padEnd(10)} ${String(largeur).padStart(4)} px  ${chemin}${v.debordement > 0 ? `  débordement ${v.debordement}px` : ''}${v.h1 !== 1 ? `  h1=${v.h1}` : ''}`);
      for (const e of ligne.erreurs) console.log(`             ${e}`);

      if (CAPTURES && A_CAPTURER[chemin] && (largeur === 390 || largeur === 1280)) {
        await s.envoyer('Emulation.setDeviceMetricsOverride', { width: largeur, height: v.hauteur, deviceScaleFactor: 1, mobile });
        await pause(600);
        const { data } = await s.envoyer('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        const nom = `${A_CAPTURER[chemin]}_${largeur === 390 ? 'mobile-390' : 'bureau-1280'}.png`;
        writeFileSync(join(racine, 'docs', 'captures', nom), Buffer.from(data, 'base64'));
        console.log(`             capture : docs/captures/${nom}`);
      }
    }
  }
  s.fermer();
} finally {
  nav.kill();
  await pause(500);
  try {
    rmSync(profil, { recursive: true, force: true });
  } catch {
    /* profil temporaire verrouillé : supprimé par le système plus tard */
  }
}

writeFileSync(join(racine, '.controle-pages.json'), JSON.stringify(rapport, null, 2));
const problemes = rapport.filter((l) => l.erreurs.length || l.debordement > 0 || !l.titre || !l.description || l.imagesSansAlt || l.imagesCassees || l.h1 !== 1);
console.log(`\n${rapport.length} contrôles, ${problemes.length} à vérifier. Détail : .controle-pages.json`);
process.exit(problemes.length ? 1 : 0);
