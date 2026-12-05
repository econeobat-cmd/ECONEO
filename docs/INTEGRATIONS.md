# Intégrations externes

Règle : aucun identifiant, aucune clé ni aucune URL de script n'est inventé. Ce qui dépend d'une configuration non faite est **À CONFIGURER**, jamais présenté comme opérationnel.

## 1. Formulaire : Google Apps Script

| | |
|---|---|
| Statut | Code complet ; **À CONFIGURER** (déploiement par Yanis) |
| Mise en service | `apps-script/README.md`, pas à pas |
| Variable du site | `PUBLIC_FORM_ENDPOINT` = URL de l'application web (`https://script.google.com/macros/s/…/exec`) |
| Secrets | uniquement dans les **propriétés du script** : `TURNSTILE_SECRET`, `NOTIFY_TO`, `SHEET_ID`, `DRIVE_FOLDER_ID`, `ALLOWED_ORIGIN` |

### Échange

- Le navigateur envoie un `POST` avec le corps JSON en `Content-Type: text/plain;charset=utf-8`. C'est une requête simple : pas de prévol CORS, qu'Apps Script ne sait pas traiter.
- Apps Script répond par une redirection 302 vers `script.googleusercontent.com`. `fetch` la suit (`redirect: "follow"`) et lit le JSON final.
- Champs envoyés : `id_envoi`, `nom`, `courriel`, `prestation` (`2d` | `revit` | `autre`), `description`, `lien_documents`, `fichiers` (`[{nom, type, base64}]`), `structure`, `telephone`, `profil`, `volume`, `surface`, `echeance`, `formats`, `langue`, `canal`, `consentement`, `turnstile`, `piege`, `duree_saisie_ms`, `origine`.
- Réponse : `{"ok": true, "ref": "ENB-D-2026-001"}` ou `{"ok": false, "code": "validation" | "turnstile" | "doublon" | "quota" | "interne"}`. Le code `doublon` porte la référence du premier envoi, et le site le traite comme un succès.

### Test technique isolé (fait le 14/11/2026)

Testé avec `scripts/mock-apps-script.mjs`, un simulateur local qui reproduit ce protocole (POST, 302 vers une autre origine, JSON avec `Access-Control-Allow-Origin: *`). Commande : `npm run test:formulaire`.

| Vérification | Résultat |
|---|---|
| Requête simple, sans prévol | OK (le simulateur signale tout prévol : aucun reçu) |
| Redirection inter-origine suivie, JSON lu | OK |
| Succès : page Merci avec référence et récapitulatif | OK |
| `ok: false` et HTTP 500 : message d'erreur, champs conservés, bouton réactivé | OK |
| Double-clic : un seul envoi | OK |
| Brouillon conservé après rechargement (sessionStorage) | OK |

**Non testé** : l'appel au vrai service Google, ses autorisations, Gmail, Sheets, Drive et la taille réelle maximale. Ces vérifications demandent le déploiement de Yanis ; le test à faire est décrit dans `apps-script/README.md`, étape 6.

### Taille des fichiers

10 Mo au total, **PROVISOIRE**. Le chiffre se modifie à deux endroits : `src/config/site.ts` (`tailleMaxOctets`) et `apps-script/Code.gs` (`TAILLE_MAX_OCTETS`). Taille réellement acceptée, mesurée lors du test réel : **[À COMPLÉTER après l'étape 6]**.

## 2. Cloudflare Turnstile

| | |
|---|---|
| Statut | **À CONFIGURER** (compte Cloudflare de Yanis, widget pour le domaine retenu) |
| Clé de site (publique) | variable `PUBLIC_TURNSTILE_SITEKEY` |
| Clé secrète | propriété `TURNSTILE_SECRET` du script, **jamais** dans le site |
| Local | clé de site de **test** officielle Cloudflare `1x00000000000000000000AA` (toujours valide), utilisée automatiquement hors production quand la variable est vide, et signalée sous le formulaire. Clé secrète de test correspondante : `1x0000000000000000000000000000000AA` |
| Production | sans clé de site, `check:publication` échoue |

Le script charge `https://challenges.cloudflare.com/turnstile/v0/api.js`, autorisé dans la CSP. Le widget est en `appearance: interaction-only` : il reste invisible tant que Cloudflare ne demande pas d'interaction.

## 3. Mesure d'audience sans cookie

| | |
|---|---|
| Statut | outil **À CONFIRMER**, identifiant **À CONFIGURER** ; **désactivée** |
| Emplacement unique | `src/components/layout/Analytics.astro` |
| Activation | `PUBLIC_ANALYTICS=cloudflare` + `PUBLIC_ANALYTICS_ID=<jeton Web Analytics>`, ou `PUBLIC_ANALYTICS=goatcounter` + `PUBLIC_ANALYTICS_ID=<code GoatCounter>` |
| Chargement | seulement si `PUBLIC_STAGE=production` ; la CSP s'adapte à l'outil choisi |

Cloudflare Web Analytics, avec un site sur Cloudflare Pages, peut aussi s'activer dans le tableau de bord sans rien changer au code. Dans ce cas, laisser les variables vides. Après activation : mettre à jour la ligne « Services tiers » dans `src/data/legal.json`.

## 4. Fiverr

- Profil : https://fr.fiverr.com/s/50A5Br1 (VALIDÉ), présent dans le pied de page, la pastille, Expertise et méthode et la page Demande.
- Liens directs des deux offres : **À CONFIGURER**, dans `src/data/offres.json`, champ `lien_fiverr` de chaque prestation. Tant qu'ils sont vides (`null`), le bouton « Voir l'offre sur Fiverr » mène au profil, avec un signalement hors production.
- Aucun widget ni appel à Fiverr : de simples liens.

## 5. Politique de sécurité du contenu (CSP)

Elle est émise en balise `meta` par chaque page (`src/config/site.ts`, fonction `politiqueContenu`) pour fonctionner aussi sur GitHub Pages. Elle n'autorise que le site, Turnstile, l'adresse du script de formulaire (et les domaines Google de la redirection) et l'outil d'audience retenu. Tous les scripts du site sont des fichiers externes (`script-src 'self'`). Les autres en-têtes (Cloudflare Pages) sont dans `public/_headers`.
