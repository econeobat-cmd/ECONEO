// Vérifie les liens internes du site construit (dist/) : pages, ressources et ancres.
// Liste aussi les liens externes (Fiverr, mailto:, tel:) pour contrôle manuel.
// Usage : npm run build && npm run check:links
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const dist = join(racine, process.argv[2] ?? 'dist');
if (!existsSync(dist)) {
  console.error('Dossier dist/ absent : lancez « npm run build » d\'abord.');
  process.exit(1);
}

// Chemin de base (GitHub Pages sans domaine) : retiré des liens avant résolution
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');

function lister(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
  });
}

const pages = lister(dist).filter((f) => f.endsWith('.html'));
const ids = new Map();
for (const p of pages) {
  const html = readFileSync(p, 'utf8');
  ids.set(p, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}

function cible(urlPage, lienBrut) {
  const [cheminSeul] = lienBrut.split(/[?#]/);
  let chemin = cheminSeul.startsWith('/') ? cheminSeul : posix.join(posix.dirname(urlPage), cheminSeul);
  if (chemin.startsWith(base)) chemin = '/' + chemin.slice(base.length);
  const fichier = join(dist, decodeURIComponent(chemin));
  if (chemin.endsWith('/')) return join(fichier, 'index.html');
  if (existsSync(fichier) && statSync(fichier).isFile()) return fichier;
  if (existsSync(join(fichier, 'index.html'))) return join(fichier, 'index.html');
  return fichier;
}

const casses = [];
const externes = new Map();
let total = 0;
for (const page of pages) {
  const urlPage = '/' + page.slice(dist.length + 1).replaceAll('\\', '/');
  const html = readFileSync(page, 'utf8');
  const liens = [...html.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
  for (const lien of liens) {
    if (!lien) continue;
    if (/^(https?:|mailto:|tel:)/.test(lien)) {
      externes.set(lien, (externes.get(lien) ?? 0) + 1);
      continue;
    }
    if (lien.startsWith('data:')) continue;
    total++;
    if (lien.startsWith('#')) {
      if (lien.length > 1 && !ids.get(page).has(lien.slice(1))) casses.push(`${urlPage} -> ${lien} (ancre absente)`);
      continue;
    }
    const fichier = cible(urlPage, lien);
    if (!existsSync(fichier)) {
      casses.push(`${urlPage} -> ${lien}`);
      continue;
    }
    const ancre = lien.split('#')[1];
    if (ancre && fichier.endsWith('.html') && !ids.get(fichier)?.has(ancre)) casses.push(`${urlPage} -> ${lien} (ancre absente)`);
  }
}

console.log(`${pages.length} pages, ${total} liens internes vérifiés.`);
console.log('\nLiens externes (à contrôler à la main) :');
for (const [lien, n] of externes) if (!lien.includes('/_astro/')) console.log(`  ${lien}  (${n})`);
if (casses.length) {
  console.error(`\n${casses.length} lien(s) interne(s) cassé(s) :`);
  for (const c of [...new Set(casses)]) console.error(`  - ${c}`);
  process.exit(1);
}
console.log('\nAucun lien interne cassé.');
