// Collections de contenu : projets du portfolio et prestations.
// Les images des projets sont désignées par leur nom de fichier (à côté du index.md) et résolues
// à la demande (src/lib/images.ts) : une image absente en local ou non autorisée en production
// n'est ni importée ni copiée dans le site.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const autorisation = z.enum(['confirmee', 'a-confirmer']);

const projets = defineCollection({
  loader: glob({ pattern: '*/index.md', base: './src/content/projets' }),
  schema: z.object({
    numero: z.string(),
    titre: z.string(),
    titre_court: z.string().optional(),
    cadre: z.enum(['mission-client', 'projet-anonymise', 'formation-personnel']),
    cadre_detail: z.string(),
    annee: z.string(),
    outils: z.array(z.string()),
    statut: z.string(),
    /** VALIDÉ (D4) : un projet sans autorisation confirmée n'est pas publié en production. */
    autorisation,
    autorisation_note: z.string(),
    ordre: z.number(),
    /** Position dans les accueils A et B (vide = absent de l'accueil). */
    accueil: z.number().nullable().default(null),
    contexte: z.string().optional(),
    problematique: z.string().optional(),
    demarche: z.string().optional(),
    role: z.string().optional(),
    livrables: z.array(z.string()).default([]),
    chiffres: z.string().optional(),
    resultat: z.string().optional(),
    commentaire: z.string().optional(),
    /** D13 : facultatif, masqué s'il est vide. */
    temps_passe: z.string().optional(),
    equipe: z.string().optional(),
    vignette: z.string(),
    images: z.array(
      z.object({
        src: z.string(),
        legende: z.string(),
        alt: z.string(),
        autorisation,
        note: z.string().optional(),
      }),
    ),
    /** Comparateur avant/après : utilisé seulement si renseigné (aucun couple autorisé à ce jour). */
    avant_apres: z
      .object({
        avant: z.string(),
        apres: z.string(),
        legende: z.string(),
      })
      .optional(),
  }),
});

const prestations = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/prestations' }),
  schema: z.object({
    code: z.enum(['2d', 'revit', 'energyplus']),
    numero: z.string(),
    ordre: z.number(),
    titre: z.string(),
    titre_court: z.string(),
    commandable: z.boolean(),
    titre_d2: z.string().optional(),
    description: z.string(),
    fournissez: z.string().optional(),
    recevez: z.string().optional(),
    livrables: z.array(z.string()).default([]),
    inclus_titre: z.enum(['dessine', 'modelise']).optional(),
    inclus: z.string().optional(),
    exclus_titre: z.enum(['non_inclus', 'non_modelise']).optional(),
    exclus: z.string().optional(),
    precision_titre: z.enum(['precision', 'besoin']).optional(),
    precision: z.string().optional(),
    note_formules: z.string().optional(),
    sur_mesure: z.string().optional(),
  }),
});

export const collections = { projets, prestations };
