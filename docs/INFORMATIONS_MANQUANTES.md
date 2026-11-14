# Informations manquantes

Reprise de `ENB_SITE_WEB/03_TECHNIQUE/informations_a_confirmer.md` (14/11/2026), avec l'endroit du code où chaque information se saisit. `npm run check:publication` liste ce qui bloque encore la mise en ligne.

Ordre : d'abord ce qui bloque la mise en ligne, puis le reste.

## Bloque la mise en ligne

| N° | Information | Statut | Où la saisir | Solution d'attente en V1 |
|---|---|---|---|---|
| I2 | Issue légale : immatriculation, mention « EI » ou « entrepreneur individuel » | À CONFIRMER | `src/data/legal.json` → `mentions` → « Mention » | `[À FOURNIR]` visible, bandeau « Page non prête à publier » |
| I3 | Adresse de domiciliation | BLOQUANT (mise en ligne) | `src/data/legal.json` → « Adresse de domiciliation » | Idem |
| I4 | Numéro RNE ou RCS, régime de TVA | BLOQUANT (mise en ligne) | `src/data/legal.json` → « Immatriculation », « TVA intracommunautaire » | Idem |
| I5 | Directeur de la publication | À CONFIRMER | `src/data/legal.json` → « Directeur de la publication » (retirer `[À CONFIRMER]`) | Prérempli « Yanis Noël » |
| I9 | Hébergeur (raison sociale, adresse, téléphone) | À CONFIRMER | `src/data/legal.json` → « Hébergeur » et « Services tiers » de la confidentialité | `[À FOURNIR]` |
| I7 | Prix publiés des 6 formules Fiverr, délais, révisions | À CONFIRMER | `src/data/offres.json` : `prix`, `delai_jours`, `revisions`, puis `statut_prix: "VALIDE"` et `verifie_le: "AAAA-MM-JJ"` | Valeurs des documents B, « prix à confirmer » visible hors production |
| I10 | Domaine | À CONFIRMER | variable `SITE_URL` (hébergeur ou `.env`) | `https://econeobat.fr` en substitut |
| I11 | Compte Cloudflare, widget Turnstile | À CONFIGURER | variable `PUBLIC_TURNSTILE_SITEKEY` ; clé secrète dans les propriétés du script | Clé de test en local |
| I12 | Déploiement Apps Script, feuille, dossier Drive | À CONFIGURER | variable `PUBLIC_FORM_ENDPOINT` ; voir `apps-script/README.md` | Mode « non configuré » |
| I15 | Durée de conservation des demandes | À CONFIRMER | `src/data/legal.json` → `confidentialite` → « Durée de conservation » | 3 ans, PROVISOIRE, marqué `[À CONFIRMER]` |
| I16 | Traces écrites des accords : client Gablok, entreprise du stage | À CONFIRMER | `src/content/projets/maison-adaptation-gablok/index.md` et `reseaux-sous-dallage/index.md` : `autorisation: confirmee` (projet **et** images), puis retirer les lignes correspondantes de `.gitignore` | Projets visibles en local, exclus de la production ; images hors dépôt |
| I17 | Extraits de coffrage sans remplissage jaune | À CONFIRMER | remplacer les PNG dans `src/content/projets/plans-de-coffrage/` puis passer `autorisation: confirmee` sur chaque image | Images en local seulement ; en production, le projet s'affiche sans visuel |
| I18 | Textes manquants des fiches projet | À CONFIRMER | `src/content/projets/*/index.md` : `commentaire` (01), `problematique` et `demarche` (02, 03, 04), `annee` (04) | `[À FOURNIR]` gris visibles |
| I19 | Titre et résumé du mémoire de M1 ; accord de l'encadrant pour les figures | À CONFIRMER / BLOQUANT (figures) | `src/i18n/fr.json` → `expertise.etudes.travaux[0]` | Texte sans figure |
| I20 | Co-auteurs et encadrants du PFE, accord de publication | À CONFIRMER / BLOQUANT (noms, figures) | `src/i18n/fr.json` → `expertise.etudes.travaux[1].cadre` | Texte sans nom ni figure |
| — | Date de mise à jour des mentions légales | À FOURNIR | `src/data/legal.json` → `mentions.maj` | `[À FOURNIR]` |
| — | Outil d'audience retenu (ligne de la confidentialité) | À CONFIGURER | `src/data/legal.json` → « Services tiers » | `[À CONFIGURER]` |

## Ne bloque pas la mise en ligne

| N° | Information | Statut | Où la saisir | Solution d'attente en V1 |
|---|---|---|---|---|
| I1 | Choix de la composition d'accueil (A ou B) | À CONFIRMER | variable `HOME_VARIANT` | `B` par défaut, sans valeur de décision ; comparaison sur `/apercu-accueil/a/` et `/b/` |
| I6 | Formulation du délai de 24 heures | À CONFIRMER | `src/config/site.ts` → `DELAI_REPONSE` (`long` et `court`) | « Réponse sous 24 heures » |
| I8 | Liens directs des 2 offres Fiverr | À CONFIGURER | `src/data/offres.json` → `lien_fiverr` | Lien vers le profil |
| I13 | Aucun courriel automatique au visiteur | VALIDÉ | — | Respecté (`Code.gs` : notification à ENB, brouillon jamais envoyé) |
| I14 | Outil d'audience et identifiant | À CONFIRMER, À CONFIGURER | variables `PUBLIC_ANALYTICS`, `PUBLIC_ANALYTICS_ID` | Désactivé |
| I21 | Questions de FAQ réellement posées | À CONFIRMER | `src/i18n/fr.json` → `prestations.faq` | FAQ provisoire de `prestations.md` |
| I22 | Recadrage mobile de l'extrait de plan (variante A) | À CONFIRMER | `src/data/accueil.json` → `planche.recadrage_mobile` (fractions de 0 à 1 ; `null` = pas de recadrage) | Partie haute du plan (62 %) |
| I23 | Libellé de la page « Expertise et méthode » | PROVISOIRE | `src/i18n/fr.json` → `commun.menu.expertise`, `expertise.d1`, `seo.expertise` | « Expertise et méthode » |
| — | Taille maximale réelle des fichiers | À MESURER | `src/config/site.ts` (`tailleMaxOctets`) et `apps-script/Code.gs` (`TAILLE_MAX_OCTETS`) | 10 Mo |
| — | Temps passé par projet (facultatif) | À CONFIRMER | champ `temps_passe` d'un projet (absent = masqué) | Masqué |
| — | Extrait autorisé pour la planche A en production | À CONFIRMER | `src/data/accueil.json` → `planche_repli` (image et textes des repères) | Vue coupée du Bâtiment S, repères PROVISOIRES tirés de la fiche du projet 03 |

Une fois une information obtenue : la saisir à l'endroit indiqué, relancer `npm run check:publication`, puis reporter la date dans `ENB_SITE_WEB/03_TECHNIQUE/informations_a_confirmer.md`.
