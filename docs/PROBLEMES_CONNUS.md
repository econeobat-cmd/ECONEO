# Problèmes connus et choix provisoires

## Problèmes connus

| # | Problème | Effet | Piste |
|---|---|---|---|
| P1 | Images Gablok et réseaux absentes du dépôt Git (choix de sécurité : pas de plan sans accord écrit dans le dépôt) | Sur une copie fraîche du dépôt, ces projets affichent « Visuel à venir » et la planche A prend l'image de repli | Une fois l'accord archivé : retirer les lignes de `.gitignore` et commiter les images |
| P2 | En production, seuls deux projets sont publiables (Bâtiment S ; coffrage sans image tant que la version sans jaune manque) | Accueil A : deux cartes au lieu de trois. Accueil B : deux lignes de réalisations. Planche A : image de repli | Réunir les accords (I16) et la version sans jaune (I17) |
| P3 | Image de repli de la planche A : rendu 3D sur fond sombre, et non plan noir sur blanc | Moins proche de la charte (« plans en noir sur blanc ») que l'extrait Gablok | Fournir un extrait de plan 2D autorisé (`src/data/accueil.json`) |
| P4 | Appel réel au service Google non testé | La mise en service peut révéler un réglage à ajuster (autorisations, taille maximale) | Test de `apps-script/README.md`, étape 6 |
| P5 | La vérification de l'origine (`ALLOWED_ORIGIN`) repose sur une valeur envoyée par le navigateur | Contrôle indicatif seulement : Apps Script ne voit pas l'en-tête `Origin` | Les vraies protections sont Turnstile (côté serveur), le champ piège, le délai minimal et les longueurs maximales |
| P6 | Le contrôle sans JavaScript signale la page 404 (texte court, 62 caractères) | Aucun : la page est volontairement courte | — |
| P7 | Turnstile n'est chargé que si une clé de site existe ; hors ligne, le script Cloudflare ne charge pas | En local sans réseau, l'envoi vers un vrai script échouera faute de jeton | Normal ; le mode non configuré et le simulateur restent utilisables |
| P8 | Le comparateur avant/après n'est utilisé nulle part | Composant prêt (`BeforeAfter.astro`), activé dès que `avant_apres` est renseigné dans un projet | Fournir un couple source/résultat autorisé |

## Choix PROVISOIRES (à valider par Yanis)

| Choix | Où | Raison |
|---|---|---|
| `HOME_VARIANT=B` par défaut | `.env`, `src/config/site.ts` | Consigne du dossier ; aucune valeur de décision |
| « Réponse sous 24 heures » | `src/config/site.ts` → `DELAI_REPONSE` | D11 |
| Prix des formules = documents B, en USD, « à partir de » | `src/data/offres.json` | D9 |
| Bouton « Voir l'offre sur Fiverr » vers le profil | `src/data/offres.json` → `lien_fiverr: null` | I8 |
| `SITE_URL=https://econeobat.fr` | `.env.example`, `astro.config.mjs` | D16 |
| Conservation : 3 ans | `src/data/legal.json` | I15 |
| Taille maximale : 10 Mo | `src/config/site.ts`, `Code.gs` | À mesurer |
| Recadrage mobile de la planche A : 62 % supérieurs du plan | `src/data/accueil.json` | I22 |
| Image et repères de repli de la planche A (Bâtiment S) | `src/data/accueil.json` → `planche_repli` | Gablok non autorisé ; textes tirés de la fiche du projet 03 |
| Textes des aperçus « Parcours » et « Méthode » du registre B (ligne 07) | `src/i18n/fr.json` → `accueil.registre.expertise_*` | Résumés courts écrits à partir des textes validés du parcours et de la méthode |
| Registre B : lignes en **liens** améliorés plutôt qu'en boutons | `src/components/home/Registre.astro` | Sans JavaScript, chaque ligne ouvre sa page. Avec JavaScript : le survol, le focus ou le premier toucher mettent à jour l'aperçu, la seconde activation ouvre la page (comportement demandé) |
| Registre B : ligne initiale = première réalisation | `HomeB.astro` | Comme la maquette (ligne 04) |
| Pages de comparaison `/apercu-accueil/a/` et `/b/` | `src/pages/apercu-accueil/` | Le paramètre d'URL ne fonctionne pas sur un site statique ; pages absentes en production |
| Numérotation des cartes de l'accueil A (01, 02, 03) indépendante du numéro de projet | `HomeA.astro` | Comme la maquette ; la fiche garde le numéro du projet |
| Libellés de cadre courts sur l'accueil (« Stage, anonymisé », « Projet universitaire ») | `src/i18n/fr.json` → `commun.cadres_court` | Repris des maquettes ; libellés complets sur la page Réalisations et les fiches |
| Mention « Police de caractères » (licence OFL) dans les mentions légales | `src/data/legal.json` | Attribution conseillée par la licence |
| Aucune année pour le projet 04 | `plans-de-coffrage/index.md` → `annee: [À FOURNIR]` | Non indiquée dans le dossier |

## Choix graphiques non spécifiés (dans la charte et l'esprit des captures)

- Conteneur : 1 200 px de contenu, plus 24 px de marge (16 px sous 640 px).
- D1 : taille de la charte en maximum, réduite à 8,2 % de la largeur sur écran étroit, césure française autorisée (pour « CONFIDENTIALITÉ » à 768 px). Accueil A : jusqu'à 60 px ; accueil B : jusqu'à 94 px.
- Étiquettes et cartouches : LAB à 11 px dans les cartouches (12 px ailleurs).
- Signalements internes : filet pointillé noir sur `#F2F3F4`, libellé en capitales. Absents en production (vérifié par `test:exclusion`).
- Bloc EnergyPlus : cadre pointillé, pour le distinguer des prestations commandables.
- Page Prestations : sommaire d'ancres sous l'en-tête.
- Fiche projet : en-tête en cartouche (numéro et titre sur fond `#F2F3F4`, puis cadre, outils, année, statut), légende de chaque image complétée par « Cadre : … ».
- Champs du formulaire : focus jaune autour du champ (contour 3 px), fond laissé blanc pour la lisibilité de la saisie.
- Page 404 : grand « 404 » en NUM.
- Formats d'image : AVIF et WebP ; le format de repli est WebP, plus léger que le PNG d'origine.

## Écarts volontaires par rapport aux maquettes

- Accueil B : une ligne « Études et recherche » ajoutée sous la méthode (exigence du cahier des charges : présente sur l'accueil quelle que soit la variante).
- Accueil B : la ligne 06 garde le titre complet du projet (« Réseaux sous dallage d'un sous-sol »), et non le titre court de la maquette.
- Accueil A : cartouche de pied en 5 cellules ; il passe en 2 colonnes sous 860 px, comme prévu.
- Mobile B : cadre et statut passent sous le titre (correction demandée), et l'image d'aperçu est limitée à 220 px de haut.
