// Repérage des informations manquantes entre crochets : [À FOURNIR ...], [À CONFIRMER ...], [À CONFIGURER ...].
// Elles restent visibles, en gris (charte : « Informations inconnues : entre crochets, en gris »).
export const MOTIF_CROCHETS = /\[(?:À FOURNIR|À CONFIRMER|À CONFIGURER)[^\]]*\]/g;

export function echapper(texte) {
  return String(texte)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
