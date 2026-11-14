/**
 * ENB : réception des demandes de proposition du site (Google Apps Script, application web).
 *
 * Ce script ne contient AUCUNE clé ni AUCUN identifiant. Tout se règle dans
 * Paramètres du projet > Propriétés du script :
 *   TURNSTILE_SECRET  clé secrète Cloudflare Turnstile
 *   NOTIFY_TO         adresse qui reçoit les notifications (econeobat@gmail.com)
 *   SHEET_ID          identifiant de la feuille Google Sheets contenant l'onglet « Demandes »
 *   DRIVE_FOLDER_ID   identifiant du dossier Drive privé qui reçoit les fichiers
 *   ALLOWED_ORIGIN    adresse du site, par ex. https://econeobat.fr (contrôle indicatif, facultatif)
 *
 * Règle VALIDÉE : aucun courriel n'est envoyé au visiteur, sous aucune forme.
 * Le script crée seulement un BROUILLON de réponse dans Gmail, jamais envoyé automatiquement,
 * et envoie une notification à NOTIFY_TO uniquement.
 *
 * Mise en service : voir apps-script/README.md.
 */

var NOM_ONGLET = 'Demandes';
var PRESTATIONS = { '2d': 'Redessin de plans 2D', revit: 'Maquette Revit', autre: 'Autre ou je ne sais pas' };
var EXTENSIONS = ['pdf', 'dwg', 'dxf', 'jpg', 'jpeg', 'png'];
var TAILLE_MAX_OCTETS = 10 * 1024 * 1024; // PROVISOIRE : 10 Mo au total, à mesurer en test
var DUREE_MIN_MS = 3000;
var DUREE_CACHE_S = 600; // 10 minutes : fenêtre de détection des doublons
var LONGUEURS = {
  nom: 120, courriel: 200, description: 2000, lien_documents: 500, structure: 160, telephone: 40,
  profil: 60, volume: 80, surface: 40, echeance: 20, formats: 60, langue: 30, canal: 160
};
var COLONNES = [
  'Référence', 'Date', 'Nom', 'Courriel', 'Téléphone', 'Structure', 'Profil', 'Prestation', 'Volume',
  'Surface', 'Échéance', 'Formats', 'Langue', 'Canal', 'Lien documents', 'Dossier Drive',
  'Lien du brouillon', 'Statut', 'Date de réponse', 'Délai de première réponse', 'Erreurs'
];

/* ------------------------------------------------------------------ */
/* Points d'entrée                                                     */
/* ------------------------------------------------------------------ */

/** Vérification simple que le déploiement répond (aucune donnée renvoyée). */
function doGet() {
  return repondre_({ ok: true, service: 'ENB demandes' });
}

function doPost(e) {
  var donnees;
  try {
    donnees = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return repondre_({ ok: false, code: 'validation' });
  }

  // 1. Robots : champ piège rempli ou saisie trop rapide -> réponse neutre.
  if (texte_(donnees.piege) !== '' || Number(donnees.duree_saisie_ms || 0) < DUREE_MIN_MS) {
    return repondre_({ ok: false, code: 'validation' });
  }

  // 2. Validation (refaite ici, indépendamment du navigateur).
  var demande = valider_(donnees);
  if (!demande) return repondre_({ ok: false, code: 'validation' });

  var props = PropertiesService.getScriptProperties();

  // Contrôle indicatif de l'origine (le navigateur l'envoie dans le corps ; il peut être falsifié).
  var origineAutorisee = props.getProperty('ALLOWED_ORIGIN');
  if (origineAutorisee && demande.origine && demande.origine !== origineAutorisee.replace(/\/$/, '')) {
    return repondre_({ ok: false, code: 'validation' });
  }

  // 3. Turnstile, vérifié côté serveur.
  if (!verifierTurnstile_(donnees.turnstile, props.getProperty('TURNSTILE_SECRET'))) {
    return repondre_({ ok: false, code: 'turnstile' });
  }

  // 4. Verrou et doublons.
  var verrou = LockService.getScriptLock();
  try {
    verrou.waitLock(20000);
  } catch (err) {
    return repondre_({ ok: false, code: 'interne' });
  }

  try {
    var cache = CacheService.getScriptCache();
    var cleCache = 'envoi_' + demande.id_envoi;
    var dejaVu = cache.get(cleCache);
    if (dejaVu) return repondre_({ ok: false, code: 'doublon', ref: dejaVu });

    if (MailApp.getRemainingDailyQuota() < 1) {
      // La demande est quand même enregistrée ; la notification est notée en erreur.
      demande.quotaEpuise = true;
    }

    var feuille = ouvrirFeuille_(props.getProperty('SHEET_ID'));
    if (!feuille) return repondre_({ ok: false, code: 'interne' });

    // 5. Numérotation ENB-D-AAAA-NNN (NNN repart à 001 chaque année).
    var ref = prochaineReference_(feuille);
    cache.put(cleCache, ref, DUREE_CACHE_S);

    var erreurs = [];
    var ligne = {
      ref: ref,
      date: new Date(),
      dossier: '',
      brouillon: ''
    };

    // 6. Fichiers dans un sous-dossier Drive privé nommé par la référence.
    try {
      ligne.dossier = enregistrerFichiers_(props.getProperty('DRIVE_FOLDER_ID'), ref, demande.fichiers);
    } catch (err) {
      erreurs.push('Drive : ' + messageErreur_(err));
    }

    // 7. Ligne de suivi.
    var numeroLigne;
    try {
      numeroLigne = ajouterLigne_(feuille, demande, ligne, erreurs);
    } catch (err) {
      // Sans ligne de suivi, la numérotation n'est pas fiable : on signale une erreur interne.
      cache.remove(cleCache);
      return repondre_({ ok: false, code: 'interne' });
    }

    // 8. Brouillon de réponse adressé au client. JAMAIS ENVOYÉ.
    try {
      ligne.brouillon = creerBrouillon_(demande, ref);
      feuille.getRange(numeroLigne, 17).setValue(ligne.brouillon);
    } catch (err) {
      noterErreur_(feuille, ref, 'Brouillon : ' + messageErreur_(err));
    }

    // 9. Notification à ENB seulement.
    try {
      if (demande.quotaEpuise) throw new Error('quota quotidien de courriels épuisé');
      notifier_(props.getProperty('NOTIFY_TO'), demande, ligne, feuille);
    } catch (err) {
      noterErreur_(feuille, ref, 'Notification : ' + messageErreur_(err));
    }

    return repondre_({ ok: true, ref: ref });
  } catch (err) {
    console.error(err);
    return repondre_({ ok: false, code: 'interne' });
  } finally {
    verrou.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Validation                                                           */
/* ------------------------------------------------------------------ */

function valider_(d) {
  var r = {};
  for (var cle in LONGUEURS) {
    r[cle] = texte_(d[cle]);
    if (r[cle].length > LONGUEURS[cle]) return null;
  }
  r.id_envoi = texte_(d.id_envoi).slice(0, 80);
  r.prestation = texte_(d.prestation);
  r.origine = texte_(d.origine).slice(0, 200);

  if (!r.id_envoi) return null;
  if (!r.nom || !r.courriel || !r.description) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.courriel)) return null;
  if (!PRESTATIONS.hasOwnProperty(r.prestation)) return null;
  if (d.consentement !== true) return null;
  if (r.lien_documents && !/^https:\/\/\S+$/i.test(r.lien_documents)) return null;

  r.fichiers = [];
  var total = 0;
  var liste = Array.isArray(d.fichiers) ? d.fichiers : [];
  if (liste.length > 20) return null;
  for (var i = 0; i < liste.length; i++) {
    var f = liste[i] || {};
    var nom = texte_(f.nom).replace(/[\\/:*?"<>|]/g, '_').slice(0, 150);
    var ext = (nom.split('.').pop() || '').toLowerCase();
    if (!nom || EXTENSIONS.indexOf(ext) === -1) return null;
    var octets;
    try {
      octets = Utilities.base64Decode(String(f.base64 || ''));
    } catch (err) {
      return null;
    }
    total += octets.length;
    if (total > TAILLE_MAX_OCTETS) return null;
    r.fichiers.push({ nom: nom, type: texte_(f.type).slice(0, 100) || 'application/octet-stream', octets: octets });
  }
  if (!r.fichiers.length && !r.lien_documents) return null;
  return r;
}

function verifierTurnstile_(jeton, secret) {
  if (!secret) return false; // sans clé secrète configurée, rien n'est accepté
  if (!jeton) return false;
  try {
    var reponse = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'post',
      payload: { secret: secret, response: String(jeton) },
      muteHttpExceptions: true
    });
    var resultat = JSON.parse(reponse.getContentText() || '{}');
    return resultat.success === true;
  } catch (err) {
    console.error('Turnstile', err);
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Feuille « Demandes »                                                 */
/* ------------------------------------------------------------------ */

function ouvrirFeuille_(idFeuille) {
  if (!idFeuille) return null;
  var classeur = SpreadsheetApp.openById(idFeuille);
  var feuille = classeur.getSheetByName(NOM_ONGLET);
  if (!feuille) {
    feuille = classeur.insertSheet(NOM_ONGLET);
  }
  if (feuille.getLastRow() === 0) {
    feuille.appendRow(COLONNES);
    feuille.setFrozenRows(1);
  }
  return feuille;
}

function prochaineReference_(feuille) {
  var annee = Utilities.formatDate(new Date(), 'Indian/Reunion', 'yyyy');
  var prefixe = 'ENB-D-' + annee + '-';
  var max = 0;
  var dernier = feuille.getLastRow();
  if (dernier > 1) {
    var refs = feuille.getRange(2, 1, dernier - 1, 1).getValues();
    for (var i = 0; i < refs.length; i++) {
      var v = String(refs[i][0] || '');
      if (v.indexOf(prefixe) === 0) {
        var n = parseInt(v.slice(prefixe.length), 10);
        if (n > max) max = n;
      }
    }
  }
  var suivant = String(max + 1);
  while (suivant.length < 3) suivant = '0' + suivant;
  return prefixe + suivant;
}

function ajouterLigne_(feuille, d, ligne, erreurs) {
  feuille.appendRow([
    ligne.ref, ligne.date, d.nom, d.courriel, d.telephone, d.structure, d.profil,
    PRESTATIONS[d.prestation], d.volume, d.surface, d.echeance, d.formats, d.langue, d.canal,
    d.lien_documents, ligne.dossier, ligne.brouillon, 'Nouvelle', '', '', erreurs.join(' | ')
  ].map(cellule_));
  var numero = feuille.getLastRow();
  // Délai de première réponse = Date de réponse (S) - Date (B), en jours.
  feuille.getRange(numero, 20).setFormula('=IF(S' + numero + '="","",S' + numero + '-B' + numero + ')');
  return numero;
}

function noterErreur_(feuille, ref, message) {
  var dernier = feuille.getLastRow();
  var refs = feuille.getRange(2, 1, Math.max(dernier - 1, 1), 1).getValues();
  for (var i = refs.length - 1; i >= 0; i--) {
    if (refs[i][0] === ref) {
      var cellule = feuille.getRange(i + 2, 21);
      var actuel = String(cellule.getValue() || '');
      cellule.setValue(actuel ? actuel + ' | ' + message : message);
      return;
    }
  }
}

/** Empêche l'interprétation d'une saisie comme formule dans la feuille. */
function cellule_(v) {
  if (typeof v !== 'string') return v;
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

/* ------------------------------------------------------------------ */
/* Drive                                                                */
/* ------------------------------------------------------------------ */

function enregistrerFichiers_(idDossier, ref, fichiers) {
  if (!fichiers.length) return '';
  if (!idDossier) throw new Error('DRIVE_FOLDER_ID non renseigné');
  var parent = DriveApp.getFolderById(idDossier);
  var dossier = parent.createFolder(ref);
  for (var i = 0; i < fichiers.length; i++) {
    var f = fichiers[i];
    dossier.createFile(Utilities.newBlob(f.octets, f.type, f.nom));
  }
  return dossier.getUrl();
}

/* ------------------------------------------------------------------ */
/* Gmail : brouillon (jamais envoyé) et notification à ENB             */
/* ------------------------------------------------------------------ */

function creerBrouillon_(d, ref) {
  var prenom = d.nom.split(/\s+/)[0] || d.nom;
  var envoye = [];
  if (d.fichiers.length) envoye.push(d.fichiers.length + ' fichier(s)');
  if (d.lien_documents) envoye.push('le lien de partage');
  var verifier = d.prestation === 'revit' ? ' (notamment les hauteurs d\'étage)' : '';
  var corps = [
    'Bonjour ' + prenom + ',',
    '',
    'Merci pour votre demande et pour les documents. J\'ai regardé [' + (envoye.join(' et ') || 'ce qui a été envoyé') + '].',
    '',
    'Pour vous faire une proposition précise, il me manque' + verifier + ' : [à compléter ou supprimer].',
    '',
    'Ce que je vous propose : [périmètre], livré en [formats], sous [délai] après validation.',
    '[Prix, ou « je vous envoie la proposition détaillée d\'ici [date] ».]',
    '',
    'Yanis',
    'EconeoBat'
  ].join('\n');
  // Les crochets sont volontaires : ce brouillon ne doit jamais partir tel quel.
  var brouillon = GmailApp.createDraft(d.courriel, 'Votre demande ' + ref, corps);
  return 'https://mail.google.com/mail/#drafts/' + brouillon.getMessage().getId();
}

function notifier_(destinataire, d, ligne, feuille) {
  if (!destinataire) throw new Error('NOTIFY_TO non renseigné');
  var e = echapper_;
  var morceaux = [PRESTATIONS[d.prestation]];
  if (d.profil) morceaux.push(d.profil.toLowerCase());
  if (d.echeance) morceaux.push('échéance ' + dateFr_(d.echeance));
  var objet = '[' + ligne.ref + '] ' + morceaux.join(', ');

  var alerte = '';
  if (d.echeance) {
    var jours = (new Date(d.echeance + 'T00:00:00') - new Date()) / 86400000;
    if (jours < 7) alerte = '<p><strong>Échéance à moins de 7 jours.</strong></p>';
  }
  var lienFeuille = feuille.getParent().getUrl();
  var fichiers = d.fichiers.map(function (f) { return e(f.nom); }).join(', ');

  var html = [
    alerte,
    '<h3>Identité et coordonnées</h3>',
    '<p>' + e(d.nom) + (d.structure ? ', ' + e(d.structure) : '') + '<br>' + e(d.courriel) + (d.telephone ? '<br>' + e(d.telephone) : '') + '</p>',
    '<h3>Prestation et profil</h3>',
    '<p>' + e(PRESTATIONS[d.prestation]) + (d.profil ? ', ' + e(d.profil) : '') + '</p>',
    '<h3>Description</h3>',
    '<p style="white-space:pre-wrap">' + e(d.description) + '</p>',
    '<h3>Documents</h3>',
    '<p>' + (fichiers ? 'Fichiers : ' + fichiers + '<br>' : '') +
      (d.lien_documents ? 'Lien : ' + e(d.lien_documents) + '<br>' : '') +
      (ligne.dossier ? 'Dossier Drive : <a href="' + e(ligne.dossier) + '">ouvrir</a>' : '') + '</p>',
    '<h3>Précisions</h3>',
    '<p>Volume : ' + e(d.volume || '-') + '<br>Surface : ' + e(d.surface || '-') + '<br>Échéance : ' + e(d.echeance ? dateFr_(d.echeance) : '-') +
      '<br>Formats : ' + e(d.formats || '-') + '<br>Langue : ' + e(d.langue || '-') + '</p>',
    '<h3>Canal</h3>',
    '<p>' + e(d.canal || '-') + '</p>',
    '<p>' + (ligne.brouillon ? '<a href="' + e(ligne.brouillon) + '">Ouvrir le brouillon</a> · ' : '') +
      '<a href="' + e(lienFeuille) + '">Ouvrir la feuille</a></p>'
  ].join('\n');

  MailApp.sendEmail({
    to: destinataire, // ENB uniquement, jamais le visiteur
    subject: objet,
    htmlBody: html,
    body: html.replace(/<[^>]+>/g, ''),
    name: 'Site ENB'
  });
}

/* ------------------------------------------------------------------ */
/* Outils                                                               */
/* ------------------------------------------------------------------ */

function repondre_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

function texte_(v) {
  return v === undefined || v === null ? '' : String(v).trim();
}

function echapper_(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dateFr_(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  return m ? m[3] + '/' + m[2] + '/' + m[1] : String(iso);
}

function messageErreur_(err) {
  return String((err && err.message) || err).slice(0, 200);
}

/**
 * À lancer à la main depuis l'éditeur après avoir renseigné les propriétés :
 * vérifie l'accès à la feuille et au dossier, sans rien envoyer ni créer de demande.
 */
function testerConfiguration() {
  var props = PropertiesService.getScriptProperties().getProperties();
  var manques = ['TURNSTILE_SECRET', 'NOTIFY_TO', 'SHEET_ID', 'DRIVE_FOLDER_ID'].filter(function (c) { return !props[c]; });
  console.log(manques.length ? 'Propriétés manquantes : ' + manques.join(', ') : 'Toutes les propriétés obligatoires sont renseignées.');
  if (props.SHEET_ID) console.log('Feuille : ' + ouvrirFeuille_(props.SHEET_ID).getParent().getName());
  if (props.DRIVE_FOLDER_ID) console.log('Dossier : ' + DriveApp.getFolderById(props.DRIVE_FOLDER_ID).getName());
  console.log('Quota de courriels restant aujourd\'hui : ' + MailApp.getRemainingDailyQuota());
}
