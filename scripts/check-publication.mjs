// Contrôle avant mise en ligne : échoue tant qu'un manque bloque la publication.
// - [À FOURNIR ...] restant dans les contenus, textes ou données
// - prix Fiverr non validés ou date de vérification absente
// - projet ou image sans autorisation confirmée
// - adresse du script de formulaire vide, clé Turnstile vide, adresse du site non définie
// Usage : npm run check:publication  (aussi lancé automatiquement par un build avec PUBLIC_STAGE=production)

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url));

function lireEnv() {
  const valeurs = {};
  for (const nom of ['.env', '.env.production', '.env.local']) {
    const chemin = join(racine, nom);
    if (!existsSync(chemin)) continue;
    for (const ligne of readFileSync(chemin, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(ligne);
      if (m) valeurs[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return { ...valeurs, ...process.env };
}

function fichiers(dossier, extensions) {
  const liste = [];
  if (!existsSync(dossier)) return liste;
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) liste.push(...fichiers(chemin, extensions));
    else if (extensions.includes(extname(nom))) liste.push(chemin);
  }
  return liste;
}

function frontmatter(texte) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(texte);
  return m ? m[1] : '';
}

export function controler() {
  const env = lireEnv();
  const problemes = [];
  const ajouter = (categorie, detail) => problemes.push({ categorie, detail });

  // 1. Informations manquantes entre crochets
  const motif = /\[(À FOURNIR|À CONFIRMER|À CONFIGURER)[^\]]*\]/g;
  for (const fichier of fichiers(join(racine, 'src', 'content'), ['.md']).concat(fichiers(join(racine, 'src', 'i18n'), ['.json']), fichiers(join(racine, 'src', 'data'), ['.json']))) {
    const texte = readFileSync(fichier, 'utf8');
    const lignes = texte.split(/\r?\n/);
    lignes.forEach((ligne, i) => {
      for (const m of ligne.matchAll(motif)) {
        // Les messages d'interface qui affichent eux-mêmes le marqueur « À CONFIGURER » ne sont pas des manques de contenu.
        // Idem pour les commentaires de statut des fichiers de données ("_statut", "_source").
        if (/"(verifie_le_absent|page_non_prete|_statut|_source)"\s*:/.test(ligne)) continue;
        ajouter('Contenu manquant', `${relative(racine, fichier)}:${i + 1} ${m[0]}`);
      }
    });
  }

  // 1 bis. Règles de rédaction (dossier de connaissance, section 7) : mots bannis, aucune mention de l'IA.
  const bannis = [
    /\bexperts?\b/i,
    /passionn[ée]/i,
    /solutions? innovantes?/i,
    /sur-mesure de qualité/i,
    /accompagnement personnalisé/i,
    /clés? en main/i,
    /révolutionn/i,
    /sublim/i,
    /\bIA\b/,
    /intelligence artificielle/i,
    /propulsé par/i,
  ];
  for (const fichier of fichiers(join(racine, 'src', 'content'), ['.md']).concat(fichiers(join(racine, 'src', 'i18n'), ['.json']), fichiers(join(racine, 'src', 'data'), ['.json']))) {
    readFileSync(fichier, 'utf8')
      .split(/\r?\n/)
      .forEach((ligne, i) => {
        if (/^\s*#/.test(ligne) || /"_(statut|source)"\s*:/.test(ligne)) return;
        for (const motif of bannis) {
          const m = ligne.match(motif);
          if (m) ajouter('Rédaction', `${relative(racine, fichier)}:${i + 1} mot à éviter « ${m[0]} »`);
        }
      });
  }

  // 2. Prix Fiverr
  const offres = JSON.parse(readFileSync(join(racine, 'src', 'data', 'offres.json'), 'utf8'));
  for (const [code, prestation] of Object.entries(offres.prestations)) {
    for (const formule of prestation.formules) {
      if (formule.statut_prix !== 'VALIDE') ajouter('Prix non validé', `${code} ${formule.nom} : statut_prix = ${formule.statut_prix}`);
    }
  }
  if (!offres.verifie_le) ajouter('Prix non validé', 'offres.json : verifie_le non renseigné');

  // 3. Autorisations des projets et des images
  for (const fichier of fichiers(join(racine, 'src', 'content', 'projets'), ['.md'])) {
    const fm = frontmatter(readFileSync(fichier, 'utf8'));
    const nom = relative(racine, fichier);
    const projet = /^autorisation:\s*(\S+)/m.exec(fm);
    if (!projet || projet[1] !== 'confirmee') ajouter('Autorisation', `${nom} : projet sans autorisation confirmée (exclu de la production)`);
    for (const m of fm.matchAll(/-\s+src:\s*(\S+)[\s\S]*?autorisation:\s*(\S+)/g)) {
      if (m[2] !== 'confirmee') ajouter('Autorisation', `${nom} : image ${m[1]} non autorisée (exclue de la production)`);
    }
  }

  // 4. Intégrations et paramètres
  if (!String(env.PUBLIC_FORM_ENDPOINT || '').trim()) ajouter('À configurer', 'PUBLIC_FORM_ENDPOINT vide : formulaire non configuré');
  else if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(env.PUBLIC_FORM_ENDPOINT.trim()))
    ajouter('À configurer', 'PUBLIC_FORM_ENDPOINT ne ressemble pas à une adresse Apps Script (https://script.google.com/macros/s/.../exec)');
  if (!String(env.PUBLIC_TURNSTILE_SITEKEY || '').trim()) ajouter('À configurer', 'PUBLIC_TURNSTILE_SITEKEY vide : protection anti-robot absente');
  if (!String(env.SITE_URL || '').trim()) ajouter('À configurer', "SITE_URL non défini : l'adresse de substitution https://econeobat.fr serait utilisée");

  return problemes;
}

const appelDirect = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (appelDirect) {
  const problemes = controler();
  if (!problemes.length) {
    console.log('check:publication : aucun manque bloquant. Publication possible après accord de Yanis.');
    process.exit(0);
  }
  const parCategorie = Object.groupBy ? Object.groupBy(problemes, (p) => p.categorie) : problemes.reduce((a, p) => ((a[p.categorie] ??= []).push(p), a), {});
  console.error(`check:publication : ÉCHEC, ${problemes.length} point(s) bloquent la mise en ligne.\n`);
  for (const [categorie, liste] of Object.entries(parCategorie)) {
    console.error(`${categorie} (${liste.length})`);
    for (const p of liste) console.error(`  - ${p.detail}`);
    console.error('');
  }
  process.exit(1);
}
