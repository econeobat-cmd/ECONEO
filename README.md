# Site EconeoBat (ENB), V1

Site vitrine statique d'EconeoBat (ENB) : redessin de plans existants sous AutoCAD et maquettes architecturales sous Revit.
Construit avec [Astro](https://astro.build) à partir du dossier de conception `ENB_SITE_WEB/`. Ce dossier est rangé à côté du projet et reste hors du dépôt.

> **Rien n'est publié.** Aucun dépôt distant, aucun déploiement, aucun domaine. Voir `docs/DEPLOIEMENT.md`.

## Installation

Prérequis : Node.js 22.12 ou plus récent (testé avec Node 26), Git.

```bash
npm install
```

```bash
npm run dev
```

Le site est alors visible sur http://localhost:4321.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement (rechargement automatique) |
| `npm run build` | Site statique dans `dist/` |
| `npm run preview` | Sert `dist/` en local (après `build`) |
| `npm run check:links` | Vérifie les liens internes de `dist/` et liste les liens externes |
| `npm run check:publication` | Contrôle avant mise en ligne : **échoue tant qu'il reste des manques** (c'est normal en V1) |
| `npm run check:pages` | Contrôle chaque page dans Chrome ou Edge headless (erreurs, 404, débordements) ; `preview` doit tourner |
| `npm run captures` | Même contrôle, plus les captures de `docs/captures/` |
| `npm run test:exclusion` | Construit comme en production dans `.test-production/` et vérifie qu'aucun projet ni image non autorisé n'y figure |
| `npm run test:formulaire` | Lance le simulateur Apps Script et un serveur de développement branché dessus (http://localhost:4322/demande/) |

## Variante de l'accueil (A ou B)

Les deux compositions sont construites. Le choix se fait par **un seul paramètre**, `HOME_VARIANT`, dans le fichier `.env` en local ou dans les variables de l'hébergeur :

```
HOME_VARIANT=A   # Planche : cadre, extrait de plan, repères numérotés, cartouche
HOME_VARIANT=B   # Index : registre numéroté et panneau d'aperçu (valeur par défaut, PROVISOIRE)
```

Pour comparer sans rien changer : **http://localhost:4321/apercu-accueil/a/** et **/apercu-accueil/b/**. Ces deux pages existent en local et en préproduction, jamais en production.

## Où modifier quoi

| Je veux modifier… | Fichier |
|---|---|
| Courriel, téléphone, profil Fiverr, délai de réponse (« Réponse sous 24 heures ») | `src/config/site.ts` |
| Textes de l'interface et des pages (accueil, prestations, expertise, demande, confirmation, 404, FAQ) | `src/i18n/fr.json` |
| Prix, délais, révisions et liens des formules Fiverr | `src/data/offres.json` (passer `statut_prix` à `"VALIDE"` et renseigner `verifie_le` : `"2026-12-01"`) |
| Périmètre des prestations (vous fournissez, livrables, inclus, exclus, sur-mesure) | `src/content/prestations/2d.md`, `revit.md`, `energyplus.md` |
| Un projet du portfolio (textes, images, autorisation) | `src/content/projets/<projet>/index.md` et images à côté |
| Extrait de plan et repères de l'accueil A | `src/data/accueil.json` |
| Mentions légales, confidentialité | `src/data/legal.json` |
| Menu et pied de page | `src/data/navigation.json` |
| Couleurs, tailles, espacements (charte : ne pas modifier l'identité) | `src/styles/tokens.css` |

Les informations manquantes sont écrites `[À FOURNIR ...]` : elles s'affichent en gris et `check:publication` les liste. La liste complète, avec l'emplacement de chaque saisie, est dans `docs/INFORMATIONS_MANQUANTES.md`.

### Ajouter un projet

1. Créer `src/content/projets/<identifiant>/index.md`, en copiant un projet existant.
2. Poser les images à côté (PNG ou JPG). Le site produit lui-même l'AVIF et le WebP.
3. Renseigner `cadre` (`mission-client`, `projet-anonymise` ou `formation-personnel`) et `autorisation` (`confirmee` ou `a-confirmer`) pour le projet **et** pour chaque image.
4. Un projet ou une image en `a-confirmer` reste visible en local, avec un bandeau, et **n'entre jamais dans le build de production**.

### Images sans autorisation écrite

Les images de Gablok et des réseaux sous dallage sont sur ce disque mais **exclues du dépôt Git** (`.gitignore`), faute de trace écrite de l'accord. Une copie fraîche du dépôt affiche donc « Visuel à venir » pour ces projets. Une fois l'accord archivé :

1. retirer la ligne correspondante de `.gitignore` ;
2. passer `autorisation: confirmee` dans le `index.md`.

## Paramètres (`.env` en local, variables de l'hébergeur en ligne)

Voir `.env.example`. Le fichier `.env` n'est jamais commité.

| Variable | Rôle | État V1 |
|---|---|---|
| `PUBLIC_STAGE` | `local`, `preview` ou `production`. Hors production, les éléments provisoires sont signalés. En production, le build échoue s'il reste un manque. | `local` |
| `HOME_VARIANT` | `A` ou `B` | `B`, PROVISOIRE |
| `SITE_URL` | Adresse publique | `https://econeobat.fr`, substitut À CONFIRMER |
| `BASE_PATH` | `/`, ou `/nom-du-depot/` pour GitHub Pages sans domaine | `/` |
| `PUBLIC_FORM_ENDPOINT` | URL de l'application web Apps Script | vide, À CONFIGURER |
| `PUBLIC_TURNSTILE_SITEKEY` | Clé de site Turnstile (publique) | vide. En local, la clé de test officielle de Cloudflare est utilisée |
| `PUBLIC_ANALYTICS`, `PUBLIC_ANALYTICS_ID` | Mesure d'audience sans cookie | désactivée, À CONFIGURER |

## Structure

```
src/
  config/site.ts           paramètres centralisés (contacts, délai, formulaire, audience, CSP)
  i18n/fr.json, en.json    textes d'interface (en.json vide : version anglaise en V1.1)
  data/                    offres.json, accueil.json, legal.json, navigation.json
  content/                 projets/<slug>/index.md + images ; prestations/*.md
  content.config.ts        schémas des contenus (champs obligatoires, cadre, autorisation)
  styles/                  tokens.css (charte), base.css (rôles typographiques, composants)
  components/
    layout/                BaseLayout, Header, Footer, FiverrBadge, StatusBanner, Analytics, PageLegale
    ui/                    Logo, Cartouche, CadreTag, ImagePlan, Signalement
    home/                  HomeA, Planche (repères), HomeB, Registre (aperçu), éléments communs
    projets/               ProjectCard, BeforeAfter (comparateur)
    prestations/           PrestationDetail, TableauFormules
    form/                  RequestForm
  scripts/formulaire.ts    validation et envoi du formulaire
  lib/                     accès aux projets et aux offres, mise en forme des textes
  pages/                   une page par adresse de l'arborescence
apps-script/               Code.gs et sa mise en service (README)
scripts/                   contrôles, simulateur Apps Script, tests
docs/                      intégrations, déploiement, informations manquantes, problèmes connus, captures
```

## Dépendances

- `astro` : générateur du site statique (il inclut `sharp`, qui produit les images AVIF et WebP).
- `@astrojs/sitemap` : plan du site.

Aucune autre dépendance. Les contrôles (`scripts/`) utilisent uniquement Node et, pour `check:pages`, le Chrome ou l'Edge déjà installé sur l'ordinateur. La police a été convertie en WOFF2 une seule fois, avec fontTools, hors du projet.

## Documents

- `TESTS_V1.md` : compte rendu des tests
- `docs/INFORMATIONS_MANQUANTES.md` : ce qu'il reste à fournir, et où le saisir
- `docs/PROBLEMES_CONNUS.md` : défauts connus et choix PROVISOIRES
- `docs/INTEGRATIONS.md` : formulaire, Turnstile, audience
- `docs/DEPLOIEMENT.md` : Cloudflare Pages et GitHub Pages
- `apps-script/README.md` : mise en service du formulaire, pas à pas
