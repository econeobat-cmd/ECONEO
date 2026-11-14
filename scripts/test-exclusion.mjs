// Test d'exclusion : construit le site comme en production dans .test-production/ (jamais dans dist/),
// puis vérifie qu'aucun projet, aucune image ni aucun signalement non publiable n'y figure.
// Usage : npm run test:exclusion
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));
const sortie = join(racine, '.test-production');
if (existsSync(sortie)) rmSync(sortie, { recursive: true, force: true });

const resultat = spawnSync('npx', ['astro', 'build', '--outDir', '.test-production'], {
  cwd: racine,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  // Adresse de formulaire factice : simule un site configuré (en production, le contrôle l'exige).
  env: {
    ...process.env,
    PUBLIC_STAGE: 'production',
    ENB_TEST_EXCLUSION: '1',
    PUBLIC_FORM_ENDPOINT: 'https://script.google.com/macros/s/TEST-EXCLUSION/exec',
  },
});
if (resultat.status !== 0) process.exit(resultat.status ?? 1);

function fichiers(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

// Fichiers et projets qui ne doivent pas être publiés tant que l'autorisation manque
const interdits = ['gablok', 'reseaux', 'plan_fondations', 'plan_ph-', 'maison-adaptation-gablok', 'reseaux-sous-dallage'];
const signalements = ['signalement', 'PROVISOIRE', 'Non publiable', 'bandeau-etape', 'Prix à confirmer', 'clé de TEST'];
const problemes = [];
for (const f of fichiers(sortie)) {
  const relatif = f.slice(sortie.length + 1).replaceAll('\\', '/');
  for (const mot of interdits) if (relatif.toLowerCase().includes(mot)) problemes.push(`fichier publié : ${relatif}`);
  if (f.endsWith('.html')) {
    const html = readFileSync(f, 'utf8');
    for (const mot of interdits) if (html.includes(`/realisations/${mot}`) || html.includes(`${mot}.`)) problemes.push(`${relatif} : référence à « ${mot} »`);
    for (const mot of signalements) if (html.includes(mot)) problemes.push(`${relatif} : signalement interne « ${mot} » visible`);
  }
}

if (problemes.length) {
  console.error(`\nTest d'exclusion : ÉCHEC (${problemes.length})`);
  for (const p of [...new Set(problemes)]) console.error(`  - ${p}`);
  process.exit(1);
}
console.log('\nTest d\'exclusion : réussi. Aucun projet, aucune image ni aucun signalement non publiable dans le build de production.');
