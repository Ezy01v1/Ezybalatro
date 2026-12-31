import type { JokerUnlock } from '@naipes/engine';

const texts = {
  playground: ['Patio de Recreo', '+8 bajas', '+8 fichas por cada carta del 2 al 5 que puntúe.'],
  watchman: ['Vigilante', '+28 1ª', '+28 fichas en la primera mano de cada ciega.'],
  ticket_booth: [
    'Taquilla',
    '+$2 gana',
    'Gana $2 al vencer una ciega con al menos dos manos sobrantes.',
  ],
  chronicler: ['Cronista', '+32 nv.3', '+32 fichas al jugar una mano de nivel 3 o superior.'],
  embroiderer: [
    'Bordador',
    '+10 sello',
    '+10 fichas en cada pasada de una carta con sello que puntúe.',
  ],
  step: ['Escalón', '+36 esc.', '+36 fichas al jugar una escalera.'],
  needle: ['Aguja', '+3 por 2', '+3 mult por cada dos que conserves en la mano.'],
  embers: ['Ascuas', '+7 mult', '+7 mult si ya agotaste tus descartes.'],
  corridor: ['Pasadizo', '+26 x3', '+26 fichas si juegas exactamente tres cartas.'],
  hinge: ['Bisagra', '+4 mult', '+4 mult por cada carta que puntúe con mejora y sello.'],
  spyglass: ['Catalejo', '+24 x1', '+24 fichas si puntúa exactamente una carta.'],
  mixed_table: ['Mesa Mixta', '+15 mult', '+15 mult si puntúan cartas de los cuatro palos.'],
  sealed_receipt: [
    'Recibo Sellado',
    '+$2 sello',
    'Gana $2 al descartar una carta con sello por primera vez en cada ciega.',
  ],
  tailor: ['Sastre', '×1,6 mult', '×1,6 mult si puntúan al menos tres cartas mejoradas.'],
  alternation: [
    'Estribillo',
    '+55 rep.',
    '+55 fichas si repites el tipo de mano que jugaste justo antes en esta ciega.',
  ],
  backstage: [
    'Entre Bastidores',
    '+75 salto',
    '+75 fichas en la primera mano después de saltar una ciega.',
  ],
  cash_drawer: ['Cajón', '+$2 caja', 'Gana $2 al entrar a la tienda si llegas con $7 o menos.'],
  spinner: [
    'Hilandera',
    '+18 sello',
    '+18 fichas por cada carta con sello y sin mejora que conserves en la mano.',
  ],
  rehearsal: ['Ensayo', '×1,5 mult', '×1,5 mult al jugar una mano de nivel 5 o superior.'],
  garland: [
    'Guirnalda',
    '+16 mult',
    '+16 mult si las cartas que puntúan tienen al menos dos tipos distintos de sello.',
  ],
  afterglow: [
    'Sobremesa',
    '+$3 gana',
    'Gana $3 al vencer una ciega con al menos dos descartes y una mano sobrantes.',
  ],
  keeper: ['Bodeguero', '+70 mazo', '+70 fichas si tu mazo tiene al menos 56 cartas.'],
  rent: ['Renta', '+14 mult', '+14 mult si tienes $5 o menos al contar el multiplicador.'],
  second_clock: ['Segundo Reloj', '×1,7 mult', '×1,7 mult en la segunda mano de cada ciega.'],
  clearance: [
    'Liquidación',
    '×2,5 mult',
    'Vende otro comodín mientras lo tienes para ganar ×2,5 mult en la primera mano de la siguiente ciega que juegues. Las ventas no se acumulan.',
  ],
  filigree: ['Filigrana', '×2,4 mult', '×2,4 mult si puntúan al menos tres cartas con sello.'],
  timbal: ['Timbal', '×2,2 mult', '×2,2 mult en la primera mano contra un jefe.'],
  cartographer: ['Cartógrafo', '×3 mult', '×3 mult al jugar una mano secreta.'],
  relay: [
    'Relevo',
    '↻2 Eco',
    'Si la primera carta que puntúa tiene sello de Eco, se repite dos veces más.',
  ],
  underground_press: [
    'Imprenta Clandestina',
    'Copia',
    'Tras vencer a un jefe puedes copiar una carta que puntuó en la mano ganadora. Conserva la mejora y el sello. Aparece en el Pase de Medianoche.',
  ],
} as const;

export const FAIR_JOKER_TEXTS = Object.fromEntries(
  Object.entries(texts).map(([id, [name, short, description]]) => [
    id,
    { name, short, description },
  ]),
);

export const UNLOCK_TEXT: Record<JokerUnlock, string> = {
  sealedDiscardWin: 'Gana una ciega en la que descartaste una carta con sello.',
  saleFirstHandWin: 'Vende un comodín y gana la siguiente ciega jugada en una sola mano.',
  secretBoss: 'Vence a un jefe con una mano secreta.',
  skipWin: 'Salta una ciega y gana la siguiente que juegues en una mano.',
  levelFive: 'Sube una mano al nivel 5.',
  sealedScorer: 'Haz puntuar una carta con sello.',
  anteFour: 'Llega al ante 4.',
  threeSealedScorers: 'Haz puntuar tres cartas con sello en la misma mano.',
  oneHandBoss: 'Vence a un jefe en una mano.',
  threeHandTypes: 'Juega tres tipos de mano distintos en la misma partida.',
};
