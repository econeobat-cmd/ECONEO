// Intégration Astro : en production (PUBLIC_STAGE=production), le build échoue si check:publication échoue.
// Seule exception : le test d'exclusion (npm run test:exclusion), qui construit dans .test-production/
// et jamais dans dist/, pour vérifier qu'aucun fichier non autorisé n'entre dans le site.
import { fileURLToPath } from 'node:url';
import { basename, join } from 'node:path';
import { readdirSync, readFileSync, statSync, rmSync, existsSync } from 'node:fs';
import { controler } from './check-publication.mjs';

export function controlePublication(etape) {
  let dossierSortie = 'dist';
  return {
    name: 'enb-controle-publication',
    hooks: {
      'astro:config:done': ({ config }) => {
        dossierSortie = basename(fileURLToPath(config.outDir));
      },
      'astro:build:start': ({ logger }) => {
        if (String(etape).toLowerCase() !== 'production') return;
        if (process.env.ENB_TEST_EXCLUSION === '1' && dossierSortie === '.test-production') {
          logger.warn('Test d\'exclusion : contrôle de publication ignoré, sortie dans .test-production/ (jamais publiable).');
          return;
        }
        const problemes = controler();
        if (problemes.length) {
          for (const p of problemes) logger.error(`${p.categorie} : ${p.detail}`);
          throw new Error(`Build de production refusé : ${problemes.length} manque(s). Lancez « npm run check:publication » pour la liste.`);
        }
        logger.info('Contrôle de publication réussi.');
      },
      // Production : suppression des fichiers de _astro/ que rien ne référence. Vite copie les originaux de toutes
      // les images du dossier des projets ; celles qui ne sont pas autorisées ne sont jamais référencées, elles
      // disparaissent donc du site publié.
      'astro:build:done': ({ dir, logger }) => {
        if (String(etape).toLowerCase() !== 'production') return;
        const supprimes = elaguer(fileURLToPath(dir));
        logger.info(`Élagage : ${supprimes.length} fichier(s) non référencé(s) retiré(s) de _astro/.`);
      },
    },
  };
}

function lister(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
  });
}

export function elaguer(sortie) {
  const dossierAstro = join(sortie, '_astro');
  if (!existsSync(dossierAstro)) return [];
  const tous = lister(sortie);
  const textes = tous.filter((f) => /\.(html|css|js|mjs|xml|json|txt|webmanifest)$/.test(f));
  const references = new Set();
  // Les fichiers texte de _astro peuvent en référencer d'autres (CSS -> police, JS -> morceaux) : on itère.
  let aLire = textes.filter((f) => !f.startsWith(dossierAstro));
  const lus = new Set();
  while (aLire.length) {
    const suivants = [];
    for (const f of aLire) {
      if (lus.has(f)) continue;
      lus.add(f);
      const contenu = readFileSync(f, 'utf8');
      for (const m of contenu.matchAll(/_astro\/([A-Za-z0-9._@-]+)/g)) {
        if (!references.has(m[1])) {
          references.add(m[1]);
          const cible = join(dossierAstro, m[1]);
          if (/\.(css|js|mjs)$/.test(m[1]) && existsSync(cible)) suivants.push(cible);
        }
      }
      // Imports relatifs entre morceaux JS (./nom.js)
      if (f.startsWith(dossierAstro)) {
        for (const m of contenu.matchAll(/["'`]\.\/([A-Za-z0-9._@-]+\.(?:js|mjs|css))["'`]/g)) {
          if (!references.has(m[1])) {
            references.add(m[1]);
            suivants.push(join(dossierAstro, m[1]));
          }
        }
      }
    }
    aLire = suivants;
  }
  const supprimes = [];
  for (const f of lister(dossierAstro)) {
    const nom = f.slice(dossierAstro.length + 1).replaceAll('\\', '/');
    if (!references.has(nom)) {
      rmSync(f);
      supprimes.push(nom);
    }
  }
  return supprimes;
}
