// Simulateur LOCAL d'une application web Google Apps Script, pour tester le formulaire sans déploiement.
// Il reproduit le comportement d'Apps Script tel que documenté :
//   POST https://script.google.com/macros/s/<id>/exec  -> 302 vers script.googleusercontent.com (autre origine)
//   GET  sur l'adresse de redirection                  -> la réponse JSON de doPost, avec Access-Control-Allow-Origin: *
// Ce n'est PAS le vrai service : aucun courriel, aucune feuille, aucun fichier n'est créé.
//
// Usage : node scripts/mock-apps-script.mjs
// puis, dans un autre terminal : PUBLIC_FORM_ENDPOINT=http://127.0.0.1:8787/exec npm run dev
//
// Cas simulés :
//   description contenant #echec    -> {"ok": false, "code": "interne"}
//   description contenant #http500  -> réponse HTTP 500 sans JSON
//   description contenant #lent     -> réponse après 8 secondes
//   piège rempli ou saisie < 3 s    -> {"ok": false, "code": "validation"}
//   même id_envoi renvoyé           -> {"ok": false, "code": "doublon", "ref": <même référence>}

import http from 'node:http';
import { randomUUID } from 'node:crypto';

const PORT_SCRIPT = Number(process.env.MOCK_PORT || 8787);
const PORT_CONTENU = PORT_SCRIPT + 1; // autre origine, comme script.googleusercontent.com
const resultats = new Map();
const envois = new Map();
let compteur = 0;

const cors = { 'Access-Control-Allow-Origin': '*' };

function traiter(corps) {
  let d;
  try {
    d = JSON.parse(corps || '{}');
  } catch {
    return { ok: false, code: 'validation' };
  }
  if ((d.piege || '').trim() || Number(d.duree_saisie_ms || 0) < 3000) return { ok: false, code: 'validation' };
  if (!d.id_envoi || !d.nom || !d.courriel || !d.description || d.consentement !== true) return { ok: false, code: 'validation' };
  if (!['2d', 'revit', 'autre'].includes(d.prestation)) return { ok: false, code: 'validation' };
  if (!(d.fichiers || []).length && !d.lien_documents) return { ok: false, code: 'validation' };
  if (envois.has(d.id_envoi)) return { ok: false, code: 'doublon', ref: envois.get(d.id_envoi) };
  if (String(d.description).includes('#echec')) return { ok: false, code: 'interne' };
  compteur += 1;
  const ref = `ENB-D-${new Date().getFullYear()}-${String(compteur).padStart(3, '0')}`;
  envois.set(d.id_envoi, ref);
  const taille = (d.fichiers || []).reduce((s, f) => s + Buffer.from(f.base64 || '', 'base64').length, 0);
  console.log(`[simulateur] demande ${ref} reçue : prestation=${d.prestation}, fichiers=${(d.fichiers || []).length} (${taille} octets), lien=${d.lien_documents ? 'oui' : 'non'}, content-type text/plain`);
  return { ok: true, ref };
}

http
  .createServer((req, res) => {
    if (req.method === 'OPTIONS') {
      // Une requête simple ne déclenche pas de prévol : si ce message apparaît, l'en-tête Content-Type est mauvais.
      console.warn('[simulateur] PRÉVOL CORS reçu : la requête n\'est pas « simple » (Apps Script ne le gère pas).');
      res.writeHead(405).end();
      return;
    }
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', ...cors }).end(JSON.stringify({ ok: true, service: 'ENB demandes (simulateur)' }));
      return;
    }
    let corps = '';
    req.on('data', (c) => (corps += c));
    req.on('end', () => {
      console.log(`[simulateur] POST ${req.url} Content-Type=${req.headers['content-type']} (${corps.length} caractères)`);
      if (corps.includes('#http500')) {
        res.writeHead(500, cors).end('Erreur simulée');
        return;
      }
      const resultat = traiter(corps);
      const jeton = randomUUID();
      resultats.set(jeton, resultat);
      const delai = corps.includes('#lent') ? 8000 : 0;
      setTimeout(() => {
        res.writeHead(302, { Location: `http://127.0.0.1:${PORT_CONTENU}/macros/echo?user_content_key=${jeton}`, ...cors }).end();
      }, delai);
    });
  })
  .listen(PORT_SCRIPT, '127.0.0.1', () => console.log(`[simulateur] « script.google.com » sur http://127.0.0.1:${PORT_SCRIPT}/exec`));

http
  .createServer((req, res) => {
    const jeton = new URL(req.url, 'http://x').searchParams.get('user_content_key');
    const resultat = resultats.get(jeton);
    if (!resultat) {
      res.writeHead(404, cors).end();
      return;
    }
    resultats.delete(jeton);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...cors }).end(JSON.stringify(resultat));
  })
  .listen(PORT_CONTENU, '127.0.0.1', () => console.log(`[simulateur] « script.googleusercontent.com » sur http://127.0.0.1:${PORT_CONTENU}`));
