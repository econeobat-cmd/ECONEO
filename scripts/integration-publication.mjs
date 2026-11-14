// Intégration Astro : en production (PUBLIC_STAGE=production), le build échoue si check:publication échoue.
import { controler } from './check-publication.mjs';

export function controlePublication(etape) {
  return {
    name: 'enb-controle-publication',
    hooks: {
      'astro:build:start': ({ logger }) => {
        if (String(etape).toLowerCase() !== 'production') return;
        const problemes = controler();
        if (problemes.length) {
          for (const p of problemes) logger.error(`${p.categorie} : ${p.detail}`);
          throw new Error(`Build de production refusé : ${problemes.length} manque(s). Lancez « npm run check:publication » pour la liste.`);
        }
        logger.info('Contrôle de publication réussi.');
      },
    },
  };
}
