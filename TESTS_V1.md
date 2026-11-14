# Compte rendu des tests de la V1

Date : 14/11/2026. Environnement : Windows 11, Node 26.13, Astro 7.4, Chrome (headless) et navigateur intégré de Claude Code.
États : définis dans `ENB_SITE_WEB/03_TECHNIQUE/criteres_validation.md`.

| État | Sens |
|---|---|
| OPÉRATIONNEL | Testé et fonctionnel sans configuration supplémentaire |
| À CONFIGURER | Code prêt, dépend d'un accès ou d'un paramètre |
| PROVISOIRE | Fonctionne avec un contenu ou un choix temporaire |
| NON TESTÉ | Préciser pourquoi |
| DÉFAUT CONNU | Problème identifié, non corrigé |

## 1. Synthèse

| Fonctionnalité | État | Précision |
|---|---|---|
| Toutes les pages de l'arborescence | OPÉRATIONNEL | 13 pages publiques + 2 pages de comparaison (hors production) + 404 |
| Accueils A et B, choix par `HOME_VARIANT` | OPÉRATIONNEL | A retenue par Yanis (14/11/2026), défaut `A` |
| Repères numérotés (A) | OPÉRATIONNEL | Clic, clavier (Tab, flèches), toucher ; un seul repère actif |
| Registre et aperçu (B) | OPÉRATIONNEL | Survol, focus, premier toucher, puis seconde activation pour ouvrir la page |
| Pastille Fiverr | OPÉRATIONNEL | Fermeture mémorisée ; absente de Demande et de Merci |
| Présélection de la prestation (`?prestation=2d|revit|autre`) | OPÉRATIONNEL | |
| Formulaire : validation, erreurs, conservation, double clic | OPÉRATIONNEL | Testé avec le simulateur et en mode non configuré |
| Formulaire : envoi réel (Gmail, Sheets, Drive) | **À CONFIGURER** | Déploiement Apps Script par Yanis (`apps-script/README.md`) |
| Formulaire non configuré | OPÉRATIONNEL | Bandeau et message, aucune confirmation |
| Turnstile | **À CONFIGURER** | Clé de test Cloudflare en local, jeton reçu |
| Mesure d'audience | **À CONFIGURER** | Emplacement prêt, désactivé |
| Prix Fiverr | OPÉRATIONNEL | Validés le 14/11/2026 |
| Liens directs des offres Fiverr | À CONFIGURER | Lien vers le profil |
| Mentions légales, confidentialité | PROVISOIRE | Renseignées le 14/11/2026 ; reste le téléphone de l'hébergeur |
| Projets 01 et 02 | OPÉRATIONNEL | Accords confirmés par Yanis le 14/11/2026, publiés |
| Images de coffrage (jaune) | OPÉRATIONNEL | Publiées telles quelles (exception assumée par Yanis) |
| Comparateur avant/après | NON TESTÉ en situation | Composant prêt, aucun couple d'images autorisé à afficher |
| Plan du site, robots.txt, données structurées | OPÉRATIONNEL | `robots.txt` interdit l'indexation hors production |
| Compatibilité GitHub Pages (`BASE_PATH`) | OPÉRATIONNEL | Build avec `/enb-site/` : liens, police et ressources corrects |
| Déploiement | À CONFIGURER | Préparé (Cloudflare Pages, GitHub Pages), rien publié |

## 2. Pages

Contrôle automatique (`npm run check:pages`, Chrome headless) sur 16 adresses × 4 largeurs (390, 768, 1 280, 1 440 px) = **64 contrôles, 0 anomalie** : titre et description présents, un seul `h1`, aucune erreur de console, aucune ressource en erreur, aucun débordement horizontal, aucune image sans `alt` ni cassée.

| Page | Adresse | Titre | Rendu 390 / 768 / 1 280 / 1 440 | État |
|---|---|---|---|---|
| Accueil (variante active) | `/` | EconeoBat (ENB) : plans 2D AutoCAD et maquettes Revit | OK | OPÉRATIONNEL |
| Accueil A (comparaison) | `/apercu-accueil/a/` | idem (variante A) | OK | OPÉRATIONNEL, hors production |
| Accueil B (comparaison) | `/apercu-accueil/b/` | idem (variante B) | OK | OPÉRATIONNEL, hors production |
| Prestations | `/prestations/` | Prestations : redessin 2D et maquette Revit, ENB | OK | PROVISOIRE (prix) |
| Réalisations | `/realisations/` | Réalisations, ENB | OK | OPÉRATIONNEL |
| Fiche 01 Gablok | `/realisations/maison-adaptation-gablok/` | | OK | OPÉRATIONNEL (commentaire `[À FOURNIR]`) |
| Fiche 02 Réseaux | `/realisations/reseaux-sous-dallage/` | | OK | OPÉRATIONNEL (textes `[À FOURNIR]`) |
| Fiche 03 Bâtiment S | `/realisations/batiment-s-maquette-revit/` | | OK | OPÉRATIONNEL (textes `[À FOURNIR]`) |
| Fiche 04 Coffrage | `/realisations/plans-de-coffrage/` | | OK | PROVISOIRE (images hors production) |
| Expertise et méthode | `/expertise-methode/` | Expertise et méthode, ENB | OK | OPÉRATIONNEL (Études : `[À FOURNIR]`) |
| Demande | `/demande/` | Demander une proposition, ENB | OK | À CONFIGURER (envoi réel) |
| Confirmation | `/demande/merci/?ref=…` | Demande envoyée, ENB | OK | OPÉRATIONNEL |
| Mentions légales | `/mentions-legales/` | Mentions légales, ENB | OK | PROVISOIRE |
| Confidentialité | `/confidentialite/` | Confidentialité, ENB | OK (défaut corrigé à 768 px) | PROVISOIRE |
| 404 | toute adresse inconnue | Page introuvable, ENB | OK | OPÉRATIONNEL |

**Lecture sans JavaScript** (`node scripts/controle-pages.mjs --sans-js`, à 390 et 1 280 px) : toutes les pages affichent leur contenu. Seule la 404 est signalée, parce que son texte est court par nature (62 caractères). Sans JavaScript, les lignes du registre B mènent directement à leur page et les explications des repères A restent toutes lisibles. Le formulaire affiche un avis avec le courriel et le téléphone.

## 3. Liens

`npm run check:links` : **15 pages, 592 liens internes vérifiés, aucun cassé** (pages, ressources, ancres comme `#etudes`, `#2d`, `#revit`).

| Lien externe | Vérification | État |
|---|---|---|
| https://fr.fiverr.com/s/K33Z6ll | Présent dans le pied, la pastille, les prestations, l'expertise et la demande ; s'ouvre dans un nouvel onglet | OPÉRATIONNEL (adresse VALIDÉE ; non ouverte depuis l'outil de test) |
| `mailto:econeobat@gmail.com` | Pied et Demande | OPÉRATIONNEL |
| `tel:+33757506778` | Pied et Demande (affiché 07 57 50 67 78) | OPÉRATIONNEL |

## 4. Interactions

| Test | Résultat | État |
|---|---|---|
| Repères A : clic sur le 3, puis flèche droite | Le repère actif passe à 3, puis à 1 ; `aria-pressed` et l'explication active suivent | OPÉRATIONNEL |
| Registre B : survol de la ligne 01 | Aperçu mis à jour (`aria-live="polite"`) | OPÉRATIONNEL |
| Registre B : premier toucher sur une ligne non active | Aperçu affiché, navigation empêchée ; second toucher : la page s'ouvre | OPÉRATIONNEL |
| Pastille : fermer, puis recharger une autre page | Masquée (localStorage) ; repli en mémoire si le stockage est bloqué | OPÉRATIONNEL |
| Pastille sur `/demande/` et `/demande/merci/` | Absente | OPÉRATIONNEL |
| `/demande/?prestation=revit` | « Maquette Revit » cochée | OPÉRATIONNEL |
| Formulaire vide envoyé | Résumé des erreurs (avec liens vers les champs) et focus sur le résumé ; messages en français | OPÉRATIONNEL |
| Courriel invalide, lien non `https://` | « Adresse courriel invalide. », « Lien invalide… » | OPÉRATIONNEL |
| Fichier de 11 Mo | « Fichiers trop lourds : 10 Mo au total… » | OPÉRATIONNEL |
| Fichier `.rvt` | « Type de fichier non accepté… » | OPÉRATIONNEL |
| Envoi moins de 3 s après l'ouverture | « Envoi trop rapide » | OPÉRATIONNEL |
| Mode non configuré, demande valide | « Formulaire non configuré : la demande est valide, mais rien n'a été transmis. » ; pas de redirection | OPÉRATIONNEL |
| Simulateur : envoi réussi (fichier + lien) | Requête `text/plain`, sans prévol ; 302 suivie ; Merci `ENB-D-2026-001` et récapitulatif | OPÉRATIONNEL (simulateur) |
| Simulateur : `ok:false`, puis HTTP 500 | Message d'erreur avec courriel et téléphone ; champs conservés ; bouton réactivé | OPÉRATIONNEL (simulateur) |
| Double clic sur Envoyer | Un seul POST reçu | OPÉRATIONNEL |
| Rechargement de la page Demande | Champs restaurés (hors fichiers) | OPÉRATIONNEL |
| Bouton pendant l'envoi | Désactivé, « Envoi en cours… », `aria-busy` | OPÉRATIONNEL |
| Envoi réel vers Apps Script (14/11/2026) | Clés de test Turnstile : page Merci ENB-D-2026-001 ; vraie clé : jeton invalide refusé (`turnstile`), champ piège refusé (`validation`), 302 + CORS vérifiés | OPÉRATIONNEL (ligne, Drive, brouillon, notification à confirmer par Yanis) |

## 5. Clavier et accessibilité

| Test | Résultat |
|---|---|
| Tab depuis le haut de page | 1. lien « Aller au contenu », 2. logo, puis le menu |
| Focus visible | Contour noir de 2 px et fond jaune `#FFE14D` (charte) sur les liens et les boutons ; champs : contour jaune et filet noir |
| Repères et registre | Atteignables au clavier ; flèches entre repères ; Entrée sur une ligne active ouvre la page |
| Cibles tactiles | Boutons, liens de navigation, pastille et repères : 44 px au moins (repère de 32 px avec zone élargie) |
| Textes alternatifs | Toutes les images ont un `alt` (contrôle automatique) |
| Moins d'animations | Transitions à 0 ms et animation de l'aperçu désactivée avec `prefers-reduced-motion` |

## 6. Design

| Critère | Vérification |
|---|---|
| Archivo seule police, auto-hébergée (WOFF2, 118 Ko) | Oui ; aucun appel à Google Fonts |
| Jaune une fois par écran, jamais en bouton | A : « document source contrôlé » ; B : ligne 08 du registre ; ailleurs : focus clavier uniquement |
| Jetons depuis un fichier unique | `src/styles/tokens.css` |
| Angles droits, aucune ombre décorative | Oui |
| Conformité aux captures A et B | Oui ; écarts listés dans `docs/PROBLEMES_CONNUS.md` |

Captures dans `docs/captures/` (mobile 390 px et bureau 1 280 px) : `accueil-A_*`, `accueil-B_*`, `prestations_*`, `fiche-projet_*`, `demande_*`. Elles sont produites en version locale, donc avec les signalements visibles.

## 7. Build et publication

| Commande | Résultat | État |
|---|---|---|
| `npm run build` | 15 pages, aucun avertissement | OPÉRATIONNEL |
| Poids | Hors images : accueil 160 Ko, Demande 156 Ko, Prestations 154 Ko (HTML, CSS, JS et police) | OPÉRATIONNEL (< 1 Mo) |
| `npm run test:exclusion` | Build de production sans projets 01 et 02, sans images non autorisées, sans signalements internes ni pages de comparaison | OPÉRATIONNEL |
| `PUBLIC_STAGE=production npm run build` | **Refusé** : « Build de production refusé : 42 manque(s) » | Attendu |
| `npm run check:publication` | **ÉCHEC attendu, 42 points** | Attendu |

Causes de l'échec de `check:publication` :

- **Contenu manquant (21)** : mentions légales (mention EI, adresse, immatriculation, TVA, hébergeur, directeur à confirmer, date) ; confidentialité (durée de conservation, outil d'audience, hébergeur) ; fiches projet (commentaire 01, problématique et démarche 02 à 04, année 04) ; Études et recherche (titre et résumé du mémoire, co-auteurs du PFE).
- **Prix non validés (7)** : 6 formules en `PROVISOIRE`, date de vérification absente.
- **Autorisations (11)** : projets 01 et 02, et leurs 6 images ; 3 images de coffrage (jaune).
- **À configurer (3)** : `PUBLIC_FORM_ENDPOINT`, `PUBLIC_TURNSTILE_SITEKEY`, `SITE_URL`.

## 8. Ce qui n'a pas été testé

- L'envoi réel vers Google Apps Script, et tout ce qui en dépend (voir § 4).
- Turnstile avec une vraie clé (compte Cloudflare à créer).
- Les navigateurs Safari et Firefox. Tests faits dans Chrome (moteur Chromium), sans fonctionnalité propre à Chromium.
- Les lecteurs d'écran (NVDA, VoiceOver) : la structure ARIA a été relue, mais pas éprouvée avec un lecteur.
- L'ouverture effective de la page Fiverr (lien externe).
