// Formulaire de demande : validation, préparation des fichiers, envoi vers Google Apps Script.
// Échange : POST, corps JSON en text/plain (requête simple, sans prévol CORS), redirection suivie.
// Réponse attendue : {"ok": true, "ref": "ENB-D-2026-001"} ou {"ok": false, "code": "..."}.
// Aucun courriel n'est envoyé au visiteur, sous aucune forme.

interface Parametres {
  endpoint: string;
  configure: boolean;
  tailleMax: number;
  dureeMin: number;
  descriptionMax: number;
  extensions: string[];
  delaiAttente: number;
  merci: string;
  turnstile: boolean;
  messages: Record<string, string>;
  prestations: string[];
}

interface FichierEnvoye {
  nom: string;
  type: string;
  base64: string;
}

declare global {
  interface Window {
    turnstile?: { reset: (cible?: string | HTMLElement) => void; getResponse: (cible?: string | HTMLElement) => string | undefined };
  }
}

const CLE_BROUILLON = 'enb-demande-brouillon';
const CLE_RECAP = 'enb-demande-recap';
const CLE_ID = 'enb-demande-id';
const MOTIF_COURRIEL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CHAMPS_BROUILLON = ['nom', 'courriel', 'description', 'lien_documents', 'structure', 'telephone', 'profil', 'volume', 'surface', 'echeance', 'langue', 'canal'];

function stockage(): Storage | null {
  try {
    const s = window.sessionStorage;
    s.setItem('__t', '1');
    s.removeItem('__t');
    return s;
  } catch {
    return null;
  }
}

function nouvelId(): string {
  if (window.crypto && 'randomUUID' in window.crypto) return window.crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

function tailleLisible(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

function lireBase64(fichier: File): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const resultat = String(lecteur.result || '');
      resoudre(resultat.slice(resultat.indexOf(',') + 1));
    };
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

export function initialiserFormulaire(form: HTMLFormElement): void {
  const p: Parametres = JSON.parse(form.dataset.parametres || '{}');
  const m = p.messages;
  const store = stockage();
  const debut = Date.now();
  const resume = form.querySelector<HTMLElement>('[data-resume]')!;
  const statut = form.querySelector<HTMLElement>('[data-statut]')!;
  const bouton = form.querySelector<HTMLButtonElement>('[data-envoyer]')!;
  const boutonTexte = form.querySelector<HTMLElement>('[data-envoyer-texte]')!;
  const compteur = form.querySelector<HTMLElement>('[data-compteur]');
  const infoFichiers = form.querySelector<HTMLElement>('[data-fichiers-info]');
  const description = form.elements.namedItem('description') as HTMLTextAreaElement;
  const fichiers = form.elements.namedItem('fichiers') as HTMLInputElement;
  let envoiEnCours = false;

  // Identifiant d'envoi : conservé jusqu'au succès (protection contre les doublons : double clic, rechargement).
  let idEnvoi = store?.getItem(CLE_ID) || nouvelId();
  store?.setItem(CLE_ID, idEnvoi);

  /* ---------- Présélection de la prestation : /demande/?prestation=2d|revit|autre ---------- */
  const demandee = new URLSearchParams(window.location.search).get('prestation');

  /* ---------- Brouillon : conservation des champs (hors fichiers) ---------- */
  const restaurer = () => {
    if (!store) return;
    try {
      const brouillon = JSON.parse(store.getItem(CLE_BROUILLON) || '{}');
      for (const nom of CHAMPS_BROUILLON) {
        const champ = form.elements.namedItem(nom) as HTMLInputElement | null;
        if (champ && typeof brouillon[nom] === 'string' && !champ.value) champ.value = brouillon[nom];
      }
      if (typeof brouillon.prestation === 'string' && !demandee) cocher('prestation', brouillon.prestation);
      if (Array.isArray(brouillon.formats)) {
        form.querySelectorAll<HTMLInputElement>('input[name="formats"]').forEach((c) => (c.checked = brouillon.formats.includes(c.value)));
      }
    } catch {
      /* brouillon illisible : ignoré */
    }
  };
  const sauver = () => {
    if (!store) return;
    const donnees: Record<string, unknown> = {};
    for (const nom of CHAMPS_BROUILLON) {
      const champ = form.elements.namedItem(nom) as HTMLInputElement | null;
      if (champ) donnees[nom] = champ.value;
    }
    donnees.prestation = valeurRadio('prestation');
    donnees.formats = valeursCases('formats');
    store.setItem(CLE_BROUILLON, JSON.stringify(donnees));
  };

  function cocher(nom: string, valeur: string) {
    form.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`).forEach((r) => (r.checked = r.value === valeur));
  }
  function valeurRadio(nom: string): string {
    return form.querySelector<HTMLInputElement>(`input[name="${nom}"]:checked`)?.value || '';
  }
  function valeursCases(nom: string): string[] {
    return [...form.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]:checked`)].map((c) => c.value);
  }
  function valeur(nom: string): string {
    const champ = form.elements.namedItem(nom) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    return champ ? String(champ.value || '').trim() : '';
  }

  restaurer();
  if (demandee && p.prestations.includes(demandee)) cocher('prestation', demandee);

  /* ---------- Compteur et informations sur les fichiers ---------- */
  const majCompteur = () => {
    if (compteur) compteur.textContent = m.compteur.replace('{n}', String(description.value.length)).replace('{max}', String(p.descriptionMax));
  };
  const majFichiers = () => {
    if (!infoFichiers) return;
    const liste = [...(fichiers.files || [])];
    const total = liste.reduce((s, f) => s + f.size, 0);
    infoFichiers.textContent = liste.length ? m.fichiers_selection.replace('{n}', String(liste.length)).replace('{taille}', tailleLisible(total)) : '';
  };
  majCompteur();
  description.addEventListener('input', majCompteur);
  fichiers.addEventListener('change', () => {
    majFichiers();
    effacerErreur('documents');
  });
  form.addEventListener('input', (ev) => {
    sauver();
    const cible = ev.target as HTMLInputElement;
    if (cible?.name) effacerErreur(cible.name === 'lien_documents' ? 'documents' : cible.name);
  });
  form.addEventListener('change', sauver);

  /* ---------- Erreurs ---------- */
  function champsDe(nom: string): HTMLElement[] {
    if (nom === 'documents') return [fichiers, form.elements.namedItem('lien_documents') as HTMLElement];
    return [...form.querySelectorAll<HTMLElement>(`[name="${nom}"]`)];
  }
  function afficherErreur(nom: string, message: string) {
    const zone = form.querySelector<HTMLElement>(`[data-erreur-de="${nom}"]`);
    if (zone) zone.textContent = message;
    champsDe(nom).forEach((c) => c.setAttribute('aria-invalid', 'true'));
  }
  function effacerErreur(nom: string) {
    const zone = form.querySelector<HTMLElement>(`[data-erreur-de="${nom}"]`);
    if (zone) zone.textContent = '';
    champsDe(nom).forEach((c) => c.removeAttribute('aria-invalid'));
  }
  function effacerTout() {
    form.querySelectorAll<HTMLElement>('[data-erreur-de]').forEach((z) => (z.textContent = ''));
    form.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
    resume.hidden = true;
    resume.replaceChildren();
    statut.textContent = '';
  }

  /* ---------- Validation (refaite côté serveur) ---------- */
  function valider(): { nom: string; message: string }[] {
    const erreurs: { nom: string; message: string }[] = [];
    if (!valeur('nom')) erreurs.push({ nom: 'nom', message: m.obligatoire });
    const courriel = valeur('courriel');
    if (!courriel) erreurs.push({ nom: 'courriel', message: m.obligatoire });
    else if (!MOTIF_COURRIEL.test(courriel)) erreurs.push({ nom: 'courriel', message: m.courriel });
    if (!p.prestations.includes(valeurRadio('prestation'))) erreurs.push({ nom: 'prestation', message: m.obligatoire });
    const desc = valeur('description');
    if (!desc) erreurs.push({ nom: 'description', message: m.obligatoire });
    else if (desc.length > p.descriptionMax) erreurs.push({ nom: 'description', message: m.longueur });

    const liste = [...(fichiers.files || [])];
    const lienDocs = valeur('lien_documents');
    const total = liste.reduce((s, f) => s + f.size, 0);
    const typeRefuse = liste.find((f) => !p.extensions.some((ext) => f.name.toLowerCase().endsWith(ext)));
    if (!liste.length && !lienDocs) erreurs.push({ nom: 'documents', message: m.documents });
    else if (typeRefuse) erreurs.push({ nom: 'documents', message: m.type });
    else if (total > p.tailleMax) erreurs.push({ nom: 'documents', message: m.taille });
    else if (lienDocs && !/^https:\/\/\S+$/i.test(lienDocs)) erreurs.push({ nom: 'documents', message: m.lien });

    const consentement = form.querySelector<HTMLInputElement>('input[name="consentement"]');
    if (!consentement?.checked) erreurs.push({ nom: 'consentement', message: m.obligatoire });
    return erreurs;
  }

  function afficherResume(erreurs: { nom: string; message: string }[]) {
    const titre = document.createElement('p');
    titre.className = 'd3';
    titre.textContent = m.titre;
    const liste = document.createElement('ul');
    for (const err of erreurs) {
      const cible = champsDe(err.nom)[0];
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = cible?.id ? `#${cible.id}` : '#';
      const libelle =
        cible?.dataset.libelle ||
        cible?.closest('fieldset')?.querySelector('legend')?.textContent ||
        (cible?.id ? form.querySelector(`label[for="${cible.id}"]`)?.textContent : '') ||
        '';
      a.textContent = `${libelle.replace('*', '').trim()} : ${err.message}`;
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        cible?.focus();
      });
      li.append(a);
      liste.append(li);
    }
    resume.replaceChildren(titre, liste);
    resume.hidden = false;
    resume.focus();
  }

  function etatEnvoi(actif: boolean) {
    envoiEnCours = actif;
    bouton.disabled = actif;
    bouton.setAttribute('aria-busy', String(actif));
    boutonTexte.textContent = actif ? m.envoi_en_cours : m.envoyer;
  }

  function echec(message: string) {
    statut.textContent = message;
    statut.setAttribute('tabindex', '-1');
    statut.focus();
    try {
      window.turnstile?.reset();
    } catch {
      /* widget absent */
    }
  }

  async function attendreJeton(delaiMax: number): Promise<string> {
    const fin = Date.now() + delaiMax;
    while (Date.now() < fin) {
      const v = (form.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]')?.value || '').trim();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 250));
    }
    return '';
  }

  /* ---------- Envoi ---------- */
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (envoiEnCours) return; // double clic
    effacerTout();

    const erreurs = valider();
    if (erreurs.length) {
      erreurs.forEach((e) => afficherErreur(e.nom, e.message));
      afficherResume(erreurs);
      return;
    }

    const duree = Date.now() - debut;
    if (duree < p.dureeMin) {
      echec(m.trop_rapide);
      return;
    }

    // Mode non configuré : aucune transmission, aucune fausse confirmation.
    if (!p.configure) {
      statut.textContent = m.non_configure_resultat;
      statut.setAttribute('tabindex', '-1');
      statut.focus();
      return;
    }

    etatEnvoi(true);
    // Le jeton Turnstile peut mettre quelques secondes à arriver (chargement ou remise à zéro après un échec).
    const jeton = p.turnstile ? await attendreJeton(5000) : '';
    if (p.turnstile && !jeton) {
      etatEnvoi(false);
      echec(m.turnstile);
      return;
    }

    try {
      const fichiersEnvoyes: FichierEnvoye[] = [];
      for (const f of [...(fichiers.files || [])]) {
        fichiersEnvoyes.push({ nom: f.name, type: f.type || 'application/octet-stream', base64: await lireBase64(f) });
      }
      const corps = {
        id_envoi: idEnvoi,
        nom: valeur('nom'),
        courriel: valeur('courriel'),
        prestation: valeurRadio('prestation'),
        description: valeur('description'),
        lien_documents: valeur('lien_documents'),
        fichiers: fichiersEnvoyes,
        structure: valeur('structure'),
        telephone: valeur('telephone'),
        profil: valeur('profil'),
        volume: valeur('volume'),
        surface: valeur('surface'),
        echeance: valeur('echeance'),
        formats: valeursCases('formats').join(', '),
        langue: valeur('langue'),
        canal: valeur('canal'),
        consentement: true,
        turnstile: jeton,
        piege: valeur('piege'),
        duree_saisie_ms: duree,
        origine: window.location.origin, // contrôle indicatif côté script (ALLOWED_ORIGIN)
      };

      const controleur = new AbortController();
      const minuterie = window.setTimeout(() => controleur.abort(), p.delaiAttente);
      const reponse = await fetch(p.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(corps),
        redirect: 'follow',
        credentials: 'omit',
        signal: controleur.signal,
      });
      window.clearTimeout(minuterie);
      const resultat = await reponse.json().catch(() => ({ ok: false, code: 'interne' }));

      if ((resultat.ok || resultat.code === 'doublon') && typeof resultat.ref === 'string') {
        store?.setItem(
          CLE_RECAP,
          JSON.stringify({
            ref: resultat.ref,
            nom: corps.nom,
            courriel: corps.courriel,
            prestation: corps.prestation,
            documents: [...fichiersEnvoyes.map((f) => f.nom), corps.lien_documents].filter(Boolean),
          }),
        );
        store?.removeItem(CLE_BROUILLON);
        store?.removeItem(CLE_ID);
        idEnvoi = nouvelId();
        window.location.assign(`${p.merci}?ref=${encodeURIComponent(resultat.ref)}`);
        return;
      }
      etatEnvoi(false);
      echec(resultat.code === 'turnstile' ? m.turnstile : m.envoi);
    } catch {
      etatEnvoi(false);
      echec(m.envoi);
    }
  });
}
