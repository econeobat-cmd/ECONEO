// Données communes aux deux accueils (A et B) : mêmes sources que les pages Prestations et Réalisations.
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import accueil from '../data/accueil.json';
import { EST_PRODUCTION, DELAI_REPONSE, lien } from '../config/site';
import t from '../i18n';
import { chargerImage, projetsAccueil, slug, vignetteProjet, estAutorise, type Projet } from './projets';

export type Prestation = CollectionEntry<'prestations'>;

export async function prestationsTriees(): Promise<Prestation[]> {
  return (await getCollection('prestations')).sort((a, b) => a.data.ordre - b.data.ordre);
}

/* ---------- Planche (variante A) ---------- */
export interface Planche {
  image: ImageMetadata | null;
  alt: string;
  legende: string;
  reperes: { x: number; y: number; texte: string }[];
  recadrage: { x0: number; y0: number; x1: number; y1: number } | null;
  /** true si l'image principale (Gablok) est remplacée par l'image de repli. */
  repli: boolean;
  /** true si l'image affichée vient d'un projet non autorisé (visible en local seulement). */
  nonAutorisee: boolean;
}

export async function planche(): Promise<Planche> {
  const principale = accueil.planche;
  const projet = (await getCollection('projets')).find((p) => slug(p) === principale.projet);
  const autorisee = projet ? estAutorise(projet) && projet.data.images.find((i) => i.src === principale.image)?.autorisation === 'confirmee' : false;
  const image = !EST_PRODUCTION || autorisee ? await chargerImage(principale.projet, principale.image) : null;
  if (image) {
    return { ...principale, image, recadrage: principale.recadrage_mobile, repli: false, nonAutorisee: !autorisee };
  }
  const r = accueil.planche_repli;
  return { ...r, image: await chargerImage(r.projet, r.image), recadrage: r.recadrage_mobile, repli: true, nonAutorisee: false };
}

/* ---------- Registre (variante B) ---------- */
export interface LigneRegistre {
  id: string;
  numero: string;
  titre: string;
  cadre: string;
  statut: string;
  href: string;
  groupe: 'prestations' | 'realisations' | 'expertise' | 'demande';
  apercu: {
    image?: ImageMetadata | null;
    alt?: string;
    texte?: string;
    colonnes?: { label: string; texte: string }[];
    legende?: string;
    note?: string;
    lien: string;
  };
  signal?: string;
}

export async function registre(): Promise<LigneRegistre[]> {
  const r = t.accueil.registre;
  const lignes: LigneRegistre[] = [];
  let n = 0;
  const num = () => String(++n).padStart(2, '0');

  for (const p of await prestationsTriees()) {
    const d = p.data;
    lignes.push({
      id: `prestation-${d.code}`,
      numero: num(),
      titre: d.titre,
      cadre: d.commandable ? r.prestation_cadre : r.energyplus_cadre,
      statut: d.commandable ? r.prestation_statut : r.energyplus_statut,
      href: d.commandable ? lien(`/prestations/#${d.code}`) : lien('/expertise-methode/#etudes'),
      groupe: 'prestations',
      apercu: d.commandable
        ? {
            colonnes: [
              { label: t.prestations.fournissez, texte: d.fournissez ?? '' },
              { label: t.prestations.recevez, texte: d.recevez ?? '' },
            ],
            legende: d.titre_d2,
            lien: r.prestation_lien,
          }
        : { texte: d.description, note: t.prestations.en_developpement, lien: r.energyplus_lien },
    });
  }

  const projets: Projet[] = await projetsAccueil(3);
  for (const p of projets) {
    const v = await vignetteProjet(p);
    lignes.push({
      id: `projet-${slug(p)}`,
      numero: num(),
      titre: p.data.titre,
      cadre: t.commun.cadres_court[p.data.cadre],
      statut: p.data.statut,
      href: lien(`/realisations/${slug(p)}/`),
      groupe: 'realisations',
      apercu: {
        image: v?.image ?? null,
        alt: v?.alt ?? p.data.titre,
        legende: v ? v.legende : p.data.cadre_detail,
        note: p.data.cadre_detail,
        lien: r.projet_lien,
      },
      signal: estAutorise(p) ? undefined : t.commun.signalements.projet_non_autorise,
    });
  }

  lignes.push({
    id: 'expertise',
    numero: num(),
    titre: r.expertise_titre,
    cadre: r.expertise_cadre,
    statut: r.expertise_statut,
    href: lien('/expertise-methode/'),
    groupe: 'expertise',
    apercu: {
      colonnes: [
        { label: r.expertise_fournissez, texte: r.expertise_fournissez_texte },
        { label: r.expertise_recevez, texte: r.expertise_recevez_texte },
      ],
      legende: t.accueil.etudes.texte,
      lien: r.expertise_lien,
    },
  });

  lignes.push({
    id: 'demande',
    numero: num(),
    titre: t.commun.bouton_principal,
    cadre: r.demande_cadre,
    statut: DELAI_REPONSE.long,
    href: lien('/demande/'),
    groupe: 'demande',
    apercu: { texte: r.demande_texte, note: DELAI_REPONSE.long, lien: r.demande_lien },
  });

  return lignes;
}
