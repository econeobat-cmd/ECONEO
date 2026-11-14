// Offres Fiverr : prix, délais, révisions, liens. Source unique : src/data/offres.json.
// PROVISOIRE (D9, I7) : prix recommandés des documents B tant que statut_prix ≠ "VALIDE".
import offres from '../data/offres.json';
import { SITE } from '../config/site';
import t from '../i18n';
import { remplir } from './texte';

export type CodeOffre = keyof typeof offres.prestations;
export const devise = offres.devise;
export const verifieLe: string | null = offres.verifie_le;

export function offre(code: string) {
  return (offres.prestations as Record<string, (typeof offres.prestations)['2d']>)[code] ?? null;
}

/** true si au moins un prix de la prestation n'est pas validé. */
export function prixAConfirmer(code: string): boolean {
  const o = offre(code);
  return !o || o.formules.some((f) => f.statut_prix !== 'VALIDE');
}

export function prixFormate(prix: number): string {
  return remplir(t.prestations.prix_valeur, { prix, devise });
}

/** Prix le plus bas, pour la mention « à partir de ». */
export function prixMinimum(code: string): string {
  const o = offre(code);
  if (!o) return '';
  return prixFormate(Math.min(...o.formules.map((f) => f.prix)));
}

/** Lien de l'offre Fiverr ; à défaut (À CONFIGURER, I8), le profil. */
export function lienFiverr(code: string): { href: string; direct: boolean } {
  const o = offre(code);
  return o?.lien_fiverr ? { href: o.lien_fiverr, direct: true } : { href: SITE.fiverrProfil, direct: false };
}

export function dateVerification(): string {
  if (!verifieLe) return t.prestations.verifie_le_absent;
  const [a, m, j] = verifieLe.split('-');
  return remplir(t.prestations.verifie_le, { date: `${j}/${m}/${a}` });
}
