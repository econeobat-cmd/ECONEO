// Mise en forme des textes issus des fichiers de données (i18n/fr.json, frontmatter).
// - [À FOURNIR ...] : gris, visible
// - ==texte== : surligneur jaune (une fois par écran au plus, règle de la charte)
// Le texte est toujours échappé avant mise en forme.
import { MOTIF_CROCHETS, echapper } from './crochets.mjs';

export function marquer(texte: string | undefined | null, options: { surligner?: boolean } = {}): string {
  if (!texte) return '';
  const { surligner = true } = options;
  let html = echapper(texte);
  html = html.replace(MOTIF_CROCHETS, (m) => `<span class="a-fournir">${m}</span>`);
  html = html.replace(/==(.+?)==/g, (_m, contenu) => (surligner ? `<mark class="hl">${contenu}</mark>` : contenu));
  return html;
}

/** Retire les marques de surlignage (variante sans jaune). */
export function sansSurlignage(texte: string): string {
  return texte.replace(/==(.+?)==/g, '$1');
}

/** Remplace {cle} par la valeur correspondante. */
export function remplir(modele: string, valeurs: Record<string, string | number>): string {
  return modele.replace(/\{(\w+)\}/g, (_m, cle) => String(valeurs[cle] ?? `{${cle}}`));
}
