// Accès aux projets : filtrage selon l'autorisation (D4) et résolution des images.
// En production, un projet ou une image sans autorisation confirmée n'est ni listé, ni importé :
// son fichier n'entre donc pas dans le site construit.
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { EST_PRODUCTION } from '../config/site';

export type Projet = CollectionEntry<'projets'>;
export type ImageProjet = Projet['data']['images'][number];
export type ImageResolue = ImageProjet & { image: ImageMetadata | null };

export const ORDRE_CADRES = ['mission-client', 'projet-anonymise', 'formation-personnel'] as const;
export type Cadre = (typeof ORDRE_CADRES)[number];

// Chargement à la demande : seules les images effectivement utilisées sont importées.
// Une image absente du disque (exclue du dépôt Git faute d'autorisation) donne null.
const modules = import.meta.glob<{ default: ImageMetadata }>('/src/content/projets/*/*.{png,jpg,jpeg,webp}');

export function slug(projet: Projet): string {
  return projet.id.replace(/\/index$/, '');
}

export function estAutorise(projet: Projet): boolean {
  return projet.data.autorisation === 'confirmee';
}

export async function chargerImage(slugProjet: string, fichier: string): Promise<ImageMetadata | null> {
  const charger = modules[`/src/content/projets/${slugProjet}/${fichier}`];
  if (!charger) return null;
  return (await charger()).default;
}

/** Projets publiables à l'étape courante, dans l'ordre éditorial. */
export async function projetsPublies(): Promise<Projet[]> {
  const tous = await getCollection('projets');
  return tous.filter((p) => !EST_PRODUCTION || estAutorise(p)).sort((a, b) => a.data.ordre - b.data.ordre);
}

/** Projets regroupés par cadre, dans l'ordre VALIDÉ : missions clients, projets anonymisés, formation. */
export async function projetsParCadre(): Promise<{ cadre: Cadre; projets: Projet[] }[]> {
  const liste = await projetsPublies();
  return ORDRE_CADRES.map((cadre) => ({ cadre, projets: liste.filter((p) => p.data.cadre === cadre) }));
}

/** Projets de l'accueil : ceux qui ont une position, complétés par les suivants jusqu'à `nombre`. */
export async function projetsAccueil(nombre = 3): Promise<Projet[]> {
  const liste = await projetsPublies();
  const choisis = liste.filter((p) => p.data.accueil !== null).sort((a, b) => (a.data.accueil ?? 0) - (b.data.accueil ?? 0));
  for (const p of liste) {
    if (choisis.length >= nombre) break;
    if (!choisis.includes(p)) choisis.push(p);
  }
  return choisis.slice(0, nombre);
}

/** Images publiables d'un projet, résolues (image null si le fichier n'est pas présent). */
export async function imagesProjet(projet: Projet): Promise<ImageResolue[]> {
  const publiables = projet.data.images.filter((i) => !EST_PRODUCTION || i.autorisation === 'confirmee');
  return Promise.all(publiables.map(async (i) => ({ ...i, image: await chargerImage(slug(projet), i.src) })));
}

/** Vignette : l'image désignée si elle est publiable, sinon la première image publiable. */
export async function vignetteProjet(projet: Projet): Promise<ImageResolue | null> {
  const images = (await imagesProjet(projet)).filter((i) => i.image);
  return images.find((i) => i.src === projet.data.vignette) ?? images[0] ?? null;
}

export async function projetSuivant(projet: Projet): Promise<Projet | null> {
  const liste = await projetsPublies();
  if (liste.length < 2) return null;
  const i = liste.findIndex((p) => p.id === projet.id);
  return liste[(i + 1) % liste.length];
}
