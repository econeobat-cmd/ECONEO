# Informations manquantes

Reprise de `ENB_SITE_WEB/03_TECHNIQUE/informations_a_confirmer.md` (14/11/2026), avec l'endroit du code où chaque information se saisit. `npm run check:publication` liste ce qui bloque encore la mise en ligne.

Ordre : d'abord ce qui bloque la mise en ligne, puis le reste. Mise à jour du 14/11/2026 : réponses de Yanis reportées (lignes VALIDÉ).

## Bloque la mise en ligne

| N° | Information | Statut | Où la saisir | Solution d'attente en V1 |
|---|---|---|---|---|
| I2 | Issue légale : immatriculation, mention « EI » ou « entrepreneur individuel » | VALIDÉ le 14/11/2026 | Mention : Entrepreneur individuel (EI) | — |
| I3 | Adresse de domiciliation | VALIDÉ le 14/11/2026 | Adresse : 1 impasse des Vents, 56140 Tréal | — |
| I4 | Numéro RNE ou RCS, régime de TVA | VALIDÉ le 14/11/2026 | SIREN 204 568 987 ; TVA non applicable, art. 293 B | — |
| I5 | Directeur de la publication | VALIDÉ le 14/11/2026 | Yanis Noël | — |
| I9 | Hébergeur | GitHub Pages, VALIDÉ le 14/11/2026 ; **téléphone de GitHub À FOURNIR** | `src/data/legal.json` → « Hébergeur » → « Téléphone » | `[À FOURNIR]` |
| I7 | Prix publiés des 6 formules Fiverr, délais, révisions | VALIDÉ le 14/11/2026 | Prix identiques aux documents B, vérifiés le 14/11/2026 | — |
| I10 | Domaine | VALIDÉ le 14/11/2026 | GitHub Pages : https://econeobat-cmd.github.io/ECONEO/ (SITE_URL + BASE_PATH=/ECONEO/) | — |
| I11 | Compte Cloudflare, widget Turnstile | À CONFIGURER | variable `PUBLIC_TURNSTILE_SITEKEY` ; clé secrète dans les propriétés du script | Clé de test en local |
| I12 | Déploiement Apps Script, feuille, dossier Drive | À CONFIGURER | variable `PUBLIC_FORM_ENDPOINT` ; voir `apps-script/README.md` | Mode « non configuré » |
| I15 | Durée de conservation des demandes | VALIDÉ le 14/11/2026 | 3 ans | — |
| I17 | Extraits de coffrage sans remplissage jaune | VALIDÉ le 14/11/2026 | Publiés tels quels (exception à la charte assumée) | — |
| I18 | Textes manquants des fiches projet | À CONFIRMER | `src/content/projets/*/index.md` : `commentaire` (01), `problematique` et `demarche` (02, 03, 04), `annee` (04) | `[À FOURNIR]` gris visibles |
| I19 | Titre et résumé du mémoire de M1 ; accord de l'encadrant pour les figures | À CONFIRMER / BLOQUANT (figures) | `src/i18n/fr.json` → `expertise.etudes.travaux[0]` | Texte sans figure |
| I20 | Co-auteurs et encadrants du PFE, accord de publication | À CONFIRMER / BLOQUANT (noms, figures) | `src/i18n/fr.json` → `expertise.etudes.travaux[1].cadre` | Texte sans nom ni figure |

## Ne bloque pas la mise en ligne

| N° | Information | Statut | Où la saisir | Solution d'attente en V1 |
|---|---|---|---|---|
| I1 | Choix de la composition d'accueil | VALIDÉ le 14/11/2026 : A | variable `HOME_VARIANT` (défaut `A`) | — |
| I6 | Formulation du délai de 24 heures | À CONFIRMER | `src/config/site.ts` → `DELAI_REPONSE` (`long` et `court`) | « Réponse sous 24 heures » |
| I8 | Liens directs des 2 offres Fiverr | À CONFIGURER | `src/data/offres.json` → `lien_fiverr` | Lien vers le profil |
| I16 | Accords : client Gablok, entreprise du stage | VALIDÉ le 14/11/2026 | — | Projets 01 et 02 publiés, images dans le dépôt |
| I13 | Aucun courriel automatique au visiteur | VALIDÉ | — | Respecté (`Code.gs` : notification à ENB, brouillon jamais envoyé) |
| I14 | Outil d'audience et identifiant | VALIDÉ le 14/11/2026 | GoatCounter ; code du compte À CONFIGURER (PUBLIC_ANALYTICS_ID) | — |
| I21 | Questions de FAQ réellement posées | À CONFIRMER | `src/i18n/fr.json` → `prestations.faq` | FAQ provisoire de `prestations.md` |
| I22 | Recadrage mobile de l'extrait de plan (variante A) | À CONFIRMER | `src/data/accueil.json` → `planche.recadrage_mobile` (fractions de 0 à 1 ; `null` = pas de recadrage) | Partie haute du plan (62 %) |
| I23 | Libellé de la page « Expertise et méthode » | PROVISOIRE | `src/i18n/fr.json` → `commun.menu.expertise`, `expertise.d1`, `seo.expertise` | « Expertise et méthode » |
| — | Taille maximale réelle des fichiers | À MESURER | `src/config/site.ts` (`tailleMaxOctets`) et `apps-script/Code.gs` (`TAILLE_MAX_OCTETS`) | 10 Mo |
| — | Temps passé par projet (facultatif) | À CONFIRMER | champ `temps_passe` d'un projet (absent = masqué) | Masqué |

Une fois une information obtenue : la saisir à l'endroit indiqué, relancer `npm run check:publication`, puis reporter la date dans `ENB_SITE_WEB/03_TECHNIQUE/informations_a_confirmer.md`.
