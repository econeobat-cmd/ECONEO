// Paramètres centralisés du site ENB.
// Chaque valeur porte son statut (VALIDÉ, PROVISOIRE, À CONFIRMER, À CONFIGURER).
// Les valeurs sensibles ou propres à l'environnement viennent des variables (.env en local,
// tableau de bord de l'hébergeur en ligne) : voir .env.example.

const env = import.meta.env;

/* ---------- Étape de publication ---------- */
export type Etape = 'local' | 'preview' | 'production';
const etapeBrute = String(env.PUBLIC_STAGE || 'local').toLowerCase();
export const ETAPE: Etape = etapeBrute === 'production' ? 'production' : etapeBrute === 'preview' ? 'preview' : 'local';
export const EST_PRODUCTION = ETAPE === 'production';
/** Bandeaux de signalement (prix à confirmer, page non prête, projet non autorisé) : jamais en production. */
export const SIGNALER = !EST_PRODUCTION;

/* ---------- Accueil ---------- */
// À CONFIRMER : choix entre A (Planche) et B (Index). B par défaut, sans valeur de décision (PROVISOIRE).
export const HOME_VARIANT: 'A' | 'B' = String(env.HOME_VARIANT || 'B').toUpperCase() === 'A' ? 'A' : 'B';

/* ---------- Identité et contacts (VALIDÉ) ---------- */
export const SITE = {
  nom: 'EconeoBat',
  sigle: 'ENB',
  nomComplet: 'EconeoBat (ENB)',
  responsable: 'Yanis Noël',
  courriel: 'econeobat@gmail.com', // VALIDÉ (D24)
  telephone: '07 57 50 67 78', // VALIDÉ (D23)
  telephoneLien: 'tel:+33757506778',
  fiverrProfil: 'https://fr.fiverr.com/s/K33Z6ll', // VALIDÉ
  zone: ['La Réunion', 'France'],
  langue: 'fr',
};

/* ---------- Délai de réponse ---------- */
// PROVISOIRE (D11, I6) : formulation À CONFIRMER. Alternative recommandée :
// « Réponse sous 24 heures, du lundi au vendredi ». Clé unique : modifier ici seulement.
export const DELAI_REPONSE = {
  long: 'Réponse sous 24 heures',
  court: 'Sous 24 heures',
};

/* ---------- Formulaire (Google Apps Script) ---------- */
// À CONFIGURER (D7, I12) : l'URL vient de PUBLIC_FORM_ENDPOINT. Vide = mode « non configuré ».
const endpoint = String(env.PUBLIC_FORM_ENDPOINT || '').trim();

// Clés de TEST officielles de Cloudflare Turnstile (documentation « Testing »), utilisées
// uniquement hors production quand aucune clé réelle n'est fournie. Elles ne protègent rien.
export const TURNSTILE_CLE_TEST = '1x00000000000000000000AA'; // « always passes »
const cleTurnstile = String(env.PUBLIC_TURNSTILE_SITEKEY || '').trim();

export const FORMULAIRE = {
  endpoint,
  configure: endpoint.length > 0,
  turnstileCle: cleTurnstile || (EST_PRODUCTION ? '' : TURNSTILE_CLE_TEST),
  turnstileTest: !cleTurnstile && !EST_PRODUCTION,
  // PROVISOIRE : 10 Mo au total, à mesurer lors du test réel avec Apps Script.
  tailleMaxOctets: 10 * 1024 * 1024,
  dureeMinMs: 3000,
  descriptionMax: 2000,
  extensions: ['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png'],
  delaiAttenteMs: 60000,
};

/* ---------- Mesure d'audience sans cookie ---------- */
// À CONFIRMER (outil) et À CONFIGURER (identifiant). Désactivée tant que les deux ne sont pas fournis.
const outil = String(env.PUBLIC_ANALYTICS || '').toLowerCase();
const idAudience = String(env.PUBLIC_ANALYTICS_ID || '').trim();
export const AUDIENCE = {
  outil: outil === 'cloudflare' || outil === 'goatcounter' ? outil : '',
  id: idAudience,
  active: (outil === 'cloudflare' || outil === 'goatcounter') && idAudience.length > 0,
};

/* ---------- Conservation des demandes ---------- */
// PROVISOIRE (I15) : 3 ans après le dernier échange pour une demande sans suite.
export const CONSERVATION_DEMANDES = '3 ans après le dernier échange pour une demande sans suite';

/* ---------- Chemins ---------- */
const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/';
/** Construit un lien interne qui respecte BASE_PATH (GitHub Pages sans domaine). */
export function lien(chemin: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(chemin)) return chemin;
  const propre = chemin.replace(/^\//, '');
  return base + propre;
}

/* ---------- Politique de sécurité du contenu (CSP) ---------- */
// Limitée au site, à Turnstile, à l'adresse du script de formulaire et à l'outil d'audience retenu.
// Émise en balise meta (fonctionne sur Cloudflare Pages et GitHub Pages). Les autres en-têtes : public/_headers.
export function politiqueContenu(): string {
  const connect = new Set(["'self'"]);
  const scripts = new Set(["'self'"]);
  const frames = new Set<string>();
  if (FORMULAIRE.endpoint) {
    try {
      connect.add(new URL(FORMULAIRE.endpoint).origin);
    } catch {
      /* adresse invalide : signalée par check:publication */
    }
    connect.add('https://script.google.com');
    connect.add('https://script.googleusercontent.com');
  }
  if (FORMULAIRE.turnstileCle) {
    scripts.add('https://challenges.cloudflare.com');
    frames.add('https://challenges.cloudflare.com');
    connect.add('https://challenges.cloudflare.com');
  }
  if (AUDIENCE.active && AUDIENCE.outil === 'cloudflare') {
    scripts.add('https://static.cloudflareinsights.com');
    connect.add('https://cloudflareinsights.com');
  }
  if (AUDIENCE.active && AUDIENCE.outil === 'goatcounter') {
    scripts.add('https://gc.zgo.at');
    connect.add(`https://${AUDIENCE.id}.goatcounter.com`);
  }
  return [
    "default-src 'self'",
    `script-src ${[...scripts].join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${[...connect].join(' ')}`,
    `frame-src ${frames.size ? [...frames].join(' ') : "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
