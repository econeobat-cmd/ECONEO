# Mise en service du formulaire (Google Apps Script)

Statut : **À CONFIGURER**. Le code est prêt (`Code.gs`). Il reste à le déployer sur le compte Google d'ENB, ce que toi seul peux faire. Tant que ce n'est pas fait, le site affiche « Formulaire non configuré : aucune demande ne sera transmise » et ne montre aucune fausse confirmation.

Ce que fait le script à chaque demande :

1. il refuse les robots : champ piège, saisie de moins de 3 secondes, jeton Turnstile vérifié auprès de Cloudflare ;
2. il refuse les doublons : même identifiant d'envoi dans les 10 minutes, donc la même référence est renvoyée ;
3. il numérote la demande (`ENB-D-2026-001`, numérotation remise à zéro chaque année) ;
4. il range les fichiers dans un sous-dossier Drive privé nommé d'après la référence ;
5. il ajoute une ligne dans la feuille « Demandes » ;
6. il crée un **brouillon** de réponse dans Gmail, adressé au client. **Le brouillon n'est jamais envoyé** : il contient volontairement des crochets à compléter ;
7. il t'envoie une notification sur econeobat@gmail.com.

**Aucun courriel n'est envoyé au visiteur, sous aucune forme.**

Durée : 20 à 30 minutes.

---

## Étape 1. Créer la feuille et le dossier (compte econeobat@gmail.com)

1. Se connecter à Google avec **econeobat@gmail.com**.
2. Google Sheets : créer une feuille vide nommée par exemple « ENB Demandes ». Le script crée lui-même l'onglet « Demandes » et ses colonnes.
3. Noter l'**identifiant de la feuille** : c'est la partie de l'adresse entre `/d/` et `/edit`.
   `https://docs.google.com/spreadsheets/d/`**`CET_IDENTIFIANT`**`/edit`
4. Google Drive : créer un dossier « ENB Demandes - fichiers ». **Ne pas le partager.**
5. Noter l'**identifiant du dossier** : la fin de l'adresse, après `/folders/`.

## Étape 2. Créer le projet Apps Script

1. Aller sur https://script.google.com, puis « Nouveau projet ». Le renommer « ENB formulaire ».
2. Effacer le contenu de `Code.gs`, puis coller **tout** le fichier `apps-script/Code.gs` du site.
3. Enregistrer (icône disquette).
4. Engrenage « Paramètres du projet » :
   - **Fuseau horaire** : `(GMT+04:00) Réunion` ;
   - en bas, **Propriétés du script**, ajouter :

| Propriété | Valeur |
|---|---|
| `TURNSTILE_SECRET` | clé **secrète** Turnstile (étape 4). Pour un premier essai en local : la clé secrète de test de Cloudflare, `1x0000000000000000000000000000000AA` |
| `NOTIFY_TO` | `econeobat@gmail.com` |
| `SHEET_ID` | identifiant de la feuille (étape 1) |
| `DRIVE_FOLDER_ID` | identifiant du dossier (étape 1) |
| `ALLOWED_ORIGIN` | facultatif. Adresse du site, par ex. `https://econeobat.fr`. Laisser vide pendant les essais en local |

Ces valeurs restent dans Google. **Ne jamais les copier dans le dépôt du site.**

## Étape 3. Autoriser et vérifier

1. Dans l'éditeur, choisir la fonction **`testerConfiguration`**, puis « Exécuter ».
2. Google demande des autorisations (Gmail, Drive, Sheets, services externes). L'écran « Google n'a pas validé cette application » est normal pour un script personnel : cliquer sur « Paramètres avancés », puis « Accéder à ENB formulaire (non sécurisé) », puis « Autoriser ».
3. Le journal d'exécution doit afficher « Toutes les propriétés obligatoires sont renseignées », le nom de la feuille et celui du dossier.

## Étape 4. Turnstile (anti-robot), sur le compte Cloudflare

1. Cloudflare, puis Turnstile, puis « Add widget ». Nom : « ENB formulaire ».
2. Domaines : le domaine retenu (par ex. `econeobat.fr`). Ajouter aussi l'adresse de préproduction (`xxx.pages.dev`).
3. Mode : **Non-interactive**.
4. Récupérer :
   - la **clé de site** (publique), à mettre dans la variable `PUBLIC_TURNSTILE_SITEKEY` de l'hébergeur ;
   - la **clé secrète**, à mettre dans la propriété `TURNSTILE_SECRET` du script, à la place de la clé de test.

En local, sans clé de site, le site utilise automatiquement la clé de site **de test** officielle de Cloudflare (`1x00000000000000000000AA`), signalée sous le formulaire. Elle n'accepte que la clé secrète de test : pour un essai local contre le vrai script, mettre temporairement la clé secrète de test dans `TURNSTILE_SECRET`, puis **remettre la vraie clé** avant la mise en ligne.

## Étape 5. Déployer en application web

1. « Déployer », puis « Nouveau déploiement », type « Application web ».
2. Description : « V1 ». **Exécuter en tant que : Moi**. **Qui a accès : Tout le monde**.
3. « Déployer », puis copier l'**URL de l'application web** (elle se termine par `/exec`).
4. Dans le site :
   - en local : créer `.env` à partir de `.env.example` et y écrire `PUBLIC_FORM_ENDPOINT=https://script.google.com/macros/s/…/exec` ;
   - en ligne : variable `PUBLIC_FORM_ENDPOINT` dans le tableau de bord de l'hébergeur.

Après une modification de `Code.gs` : « Déployer », puis « Gérer les déploiements », le crayon, Version « Nouvelle version », puis « Déployer ». L'URL reste la même.

## Étape 6. Test réel, à faire par toi

Le test technique isolé a été fait avec un **simulateur local** (`npm run test:formulaire`) qui reproduit le protocole d'Apps Script : requête simple `text/plain`, redirection 302 vers une autre origine, réponse JSON. **L'appel au vrai service Google n'a pas pu être testé sans ton déploiement.**

Avec `.env` rempli, lancer `npm run dev`, ouvrir http://localhost:4321/demande/, puis vérifier :

| # | Action | Résultat attendu |
|---|---|---|
| 1 | Envoyer une demande complète avec un petit PDF | Page Merci avec `ENB-D-2026-001` ; notification reçue ; brouillon dans Gmail (non envoyé) ; ligne dans « Demandes » ; dossier Drive avec le PDF |
| 2 | Vérifier la boîte de l'adresse de test du visiteur | **Aucun courriel reçu** |
| 3 | Double-cliquer sur « Envoyer », puis recharger Merci | Une seule ligne, une seule référence |
| 4 | Envoyer le formulaire moins de 3 s après l'ouverture | Message « Envoi trop rapide » |
| 5 | Fichiers de 8 Mo, puis de 10 Mo au total | Noter ce qui passe ; reporter la taille réelle dans `docs/INTEGRATIONS.md` (10 Mo est PROVISOIRE) |
| 6 | Couper le Wi-Fi puis envoyer | Message d'erreur avec courriel et téléphone ; champs conservés |
| 7 | Dans « Demandes », saisir une date en « Date de réponse » | « Délai de première réponse » se calcule |

Envoyer une requête au script avec le champ piège rempli (simulation de robot) doit donner `{"ok":false,"code":"validation"}` et ne créer aucune ligne.

## Limites connues

- Compte Gmail personnel : 100 destinataires de courriel par jour pour les scripts. Une demande en consomme un (la notification). Quota épuisé : la demande est enregistrée, l'erreur est notée dans la colonne « Erreurs ».
- Taille des fichiers : un envoi en base64 alourdit d'environ 33 %. Au-delà de 10 Mo, le visiteur doit passer par un lien de partage.
- L'URL du script est publique par nature. Elle ne permet que de déposer une demande, et aucune donnée n'est renvoyée au navigateur hormis la référence.
