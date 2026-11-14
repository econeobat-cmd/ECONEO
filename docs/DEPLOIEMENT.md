# Déploiement (préparé, rien n'est publié)

**Aucune de ces étapes n'a été exécutée.** Créer un dépôt distant, publier, acheter un domaine ou créer un compte demande l'accord explicite de Yanis.

## Avant toute mise en ligne

1. `npm run check:publication` doit passer : mentions légales complètes, prix validés, autorisations confirmées, formulaire et Turnstile configurés, `SITE_URL` défini.
2. `PUBLIC_STAGE=production` dans les variables de l'hébergeur. Le build échoue lui-même tant qu'un manque subsiste.
3. Vérifier qu'aucun secret ne figure dans le dépôt ni dans son historique : `git log -p | findstr /i "secret key token"`.
4. Choisir la variante d'accueil (`HOME_VARIANT`).

## Variables à déclarer chez l'hébergeur

| Variable | Valeur |
|---|---|
| `PUBLIC_STAGE` | `preview` pour une préproduction, `production` pour le site public |
| `HOME_VARIANT` | `A` ou `B` |
| `SITE_URL` | `https://econeobat.fr` (ou le domaine retenu) |
| `BASE_PATH` | `/` (Cloudflare Pages, ou GitHub Pages avec domaine) ; `/nom-du-depot/` (GitHub Pages sans domaine) |
| `PUBLIC_FORM_ENDPOINT` | URL `/exec` du script |
| `PUBLIC_TURNSTILE_SITEKEY` | clé de site Turnstile |
| `PUBLIC_ANALYTICS`, `PUBLIC_ANALYTICS_ID` | facultatif (voir `INTEGRATIONS.md`) |

Node.js : version 22 ou plus récente (`NODE_VERSION=22` sur Cloudflare Pages).

## Choix retenu (14/11/2026) : GitHub Pages

Compte `econeobat-cmd`, dépôt `ECONEO` : variables `SITE_URL=https://econeobat-cmd.github.io`, `BASE_PATH=/ECONEO/`, `PUBLIC_ANALYTICS=goatcounter`. **Rappel : le dépôt sera public**, mentions légales comprises (ton adresse y figure, comme sur le site lui-même). Création du dépôt et publication : sur ton accord explicite seulement.

## Option 1 : Cloudflare Pages (non retenue)

Le dépôt peut rester **privé**.

1. Créer un dépôt **privé** sur GitHub et y pousser le code, après accord de Yanis.
2. Cloudflare, puis Workers et Pages, puis « Create », puis Pages, puis « Connect to Git ». Choisir le dépôt.
3. Réglages de build :
   - Framework preset : Astro
   - Build command : `npm run build`
   - Build output directory : `dist`
   - Variables : le tableau ci-dessus (`PUBLIC_STAGE=preview` pour commencer)
4. Premier déploiement sur `xxx.pages.dev` : faire le test réel du formulaire (`apps-script/README.md`, étape 6), en ajoutant ce domaine au widget Turnstile.
5. Domaine : « Custom domains », puis ajouter le domaine (HTTPS automatique).
6. Passer `PUBLIC_STAGE=production` et `SITE_URL`, puis redéployer.

`public/_headers` applique les en-têtes de sécurité et le cache des fichiers `_astro/`.

## Option 2 : GitHub Pages

Avec un compte gratuit, **le dépôt doit être public** : tout ce qui est poussé est lisible, historique compris. Vérifier qu'aucune image non autorisée ni aucune donnée privée n'a été commitée. Les images Gablok et réseaux sont exclues par `.gitignore`.

1. Créer le dépôt GitHub et y pousser le code, après accord de Yanis.
2. Settings, puis Pages, puis Source : **GitHub Actions**.
3. Settings, puis Secrets and variables, puis Actions, onglet **Variables** : créer les variables du tableau. Ce sont des valeurs publiques par nature, aucune n'est secrète.
4. Sans domaine : `BASE_PATH=/nom-du-depot/` et `SITE_URL=https://<compte>.github.io`.
5. Actions, puis « Déploiement GitHub Pages », puis « Run workflow ». Le workflow `.github/workflows/deploiement-github-pages.yml` se lance **à la main uniquement**.

Limites : pas de fichier `_headers` (seule la CSP en balise `meta` s'applique) ; la page 404 est servie automatiquement (`404.html`).

## Vérifier un build avant de publier

```bash
npm run build
```

```bash
npm run preview
```

```bash
npm run check:links
```

```bash
npm run check:pages
```

`npm run test:exclusion` construit le site comme en production dans `.test-production/`, sans le contrôle de publication. Il vérifie qu'aucun projet, aucune image ni aucun signalement non publiable n'y figure. **Ce dossier n'est jamais à publier.**
