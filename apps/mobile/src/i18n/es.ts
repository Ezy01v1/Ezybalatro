import { RUN_HANDS, type HandCategory, type RunHand, type Rank, type Suit } from '@naipes/engine';
import { FAIR_JOKER_TEXTS } from './fair-jokers';

// Suit characters inside text carry U+FE0E (text presentation): without it Android draws ♥ and ♦
// with the red color-emoji font. Cards use SVG suits (SuitIcon) instead of text.

/** "Choose N cards" copy, shared by the picking panel and the engine-error text. */
const pickCards = (min: number, max: number) =>
  min === max
    ? `Elige ${max} ${max === 1 ? 'carta' : 'cartas'}`
    : min === 1
      ? `Elige hasta ${max} cartas`
      : `Elige de ${min} a ${max} cartas`;

/** All user-facing strings live here (es-419) so they can be translated later. */
export const es = {
  appName: 'EzyAb2',
  home: {
    roguelike: 'Roguelike',
    continueRun: 'Continuar run',
    continueHint: (ante: number) => `Vas en el nivel ${ante}`,
    newRun: 'Nueva run',
    seededRun: 'Jugar con semilla',
    modes: 'Más modos',
    corruptSave: 'No pudimos recuperar tu run anterior. Puedes empezar una nueva.',
  },
  menu: {
    settings: 'Ajustes',
    settingsGlyph: '⚙︎',
    balanceA11y: (n: string) => `Tu saldo: ${n} fichas`,
    welcomeChips: 'Te damos 10.000 fichas al entrar',
    offline: 'Sin conexión',
    roguelikeHint: 'Un jugador · sin conexión',
    runInProgress: (n: number) => `Run en curso · Nivel ${n}`,
    quickTable: 'Mesa rápida',
    tableTitle: 'Mesa',
    tableHint: "Hold'em en vivo · fichas virtuales",
  },
  settings: {
    title: 'Ajustes',
    sound: 'Sonido',
    soundHelp: 'Efectos de cartas, fichas y premios.',
    music: 'Música',
    musicVolume: (value: number) => `Volumen de música: ${value} %`,
    musicDown: 'Bajar volumen de música',
    musicUp: 'Subir volumen de música',
    haptics: 'Vibración',
    hapticsHelp: 'Un toque al elegir cartas y al puntuar.',
    repeatTutorial: 'Repetir tutorial',
    profile: 'Perfil y cuenta',
    back: 'Volver',
  },
  progress: {
    title: 'Progreso',
    tabs: { stats: 'Estadísticas', collection: 'Colección', history: 'Historial' },
    empty: 'Juega tu primera run y aquí verás tus números.',
    played: 'Runs jugadas',
    won: 'Runs ganadas',
    winRate: (percent: number) => `${percent} %`,
    streak: 'Racha de victorias',
    bestStreak: (n: number) => `Mejor: ${n}`,
    bestAnte: 'Nivel más alto',
    ofAntes: (n: number) => `de ${n}`,
    bestHand: 'Mejor mano',
    openRecord: 'Ver mano récord',
    recordTitle: 'Mano récord',
    recordLevel: (level: number, ante: number) => `Mano nivel ${level} · Ante ${ante}`,
    recordCards: 'Cartas jugadas',
    recordJokers: 'Comodines en orden',
    recordSteps: 'Cómo se contó',
    hideSteps: 'Ocultar conteo',
    moreSteps: 'Ver más pasos',
    noScore: 'No puntuó',
    endless: 'Infinito',
    recordCopy: 'Copiar ficha y semilla',
    noJokers: 'Sin comodines',
    emptyHistory: 'Tus últimas partidas aparecerán aquí.',
    historyStatus: { won: 'Victoria', lost: 'Derrota', abandoned: 'Abandonada' },
    historyEntry: (ante: number, score: string) => `Ante ${ante} · Mejor mano ${score}`,
    locked: 'Bloqueado',
    favorite: 'Mano favorita',
    times: (n: number) => (n === 1 ? '1 vez' : `${n} veces`),
    jokers: (found: number, total: number) => `Comodines ${found}/${total}`,
    jokersHelp: '× Bloqueado · ? Por descubrir · ★ Ganaste con él.',
    wonWith: 'ganaste con él',
    hiddenA11y: (rarity: string) => `Sin descubrir, ${rarity}`,
    bosses: (beaten: number, total: number) => `Jefes vencidos ${beaten}/${total}`,
    hiddenBosses: (n: number) => (n === 1 ? '1 jefe sin vencer' : `${n} jefes sin vencer`),
    back: 'Volver',
  },
  help: {
    title: 'Cómo se juega',
    open: 'Ayuda',
    openGlyph: '?',
    back: 'Volver',
  },
  tutorial: {
    progress: (n: number, total: number) => `Paso ${n} de ${total}`,
    next: 'Siguiente',
    skip: 'Saltar tutorial',
    startRun: 'Jugar mi primera run',
    finish: 'Volver',
  },
  profile: {
    title: 'Perfil',
    back: 'Volver',
    nicknameLabel: 'Apodo',
    nicknameHelp: 'De 3 a 20 letras, números o guion bajo (_).',
    nicknameInvalid: 'Usa de 3 a 20 letras, números o guion bajo (_).',
    nicknameTaken: 'Ese apodo ya está en uso. Prueba con otro.',
    save: 'Guardar apodo',
    saving: 'Guardando…',
    saved: 'Apodo guardado',
    saveFailed: 'No pudimos guardar el apodo. Inténtalo de nuevo.',
    balanceLabel: 'Fichas',
    refill: 'Cada día (UTC), si tienes menos de 2.000 fichas, te las completamos hasta 2.000.',
    guestTitle: 'Cuenta de invitado',
    guestBody:
      'Tu cuenta vive en este teléfono. Si desinstalas la app o borras sus datos, la pierdes junto con tus fichas.',
    loadFailed: 'No pudimos cargar tu perfil.',
    retry: 'Reintentar',
    offline: 'Sin conexión: conéctate para editar tu perfil.',
    deleteTitle: 'Borrar cuenta',
    deleteAction: 'Borrar mi cuenta',
    deleteWarning:
      'Se borran tu apodo y tus fichas, y no se puede deshacer. Si estás sentado en una mesa, te levantamos. Tu run del roguelike se queda en este teléfono.',
    deleteConfirm: 'Sí, borrar mi cuenta',
    deleteCancel: 'Cancelar',
    deleting: 'Borrando…',
    deleteBusy: 'Estás en una mano en juego. Espera a que termine e inténtalo de nuevo.',
    deleteOffline: 'Sin conexión: no se puede borrar la cuenta ahora.',
    deleteFailed: 'No pudimos borrar tu cuenta. Inténtalo de nuevo.',
  },
  table: {
    resyncing: 'Acción no válida, actualizando la mesa…',
    genericError: 'Algo salió mal. Inténtalo de nuevo.',
    searching: 'Buscando mesa…',
    waking: 'El servidor está despertando. Puede tardar hasta un minuto.',
    reconnecting: 'Reconectando…',
    connectFailed: 'No pudimos conectar con la mesa. Revisa tu conexión.',
    tableClosed: 'La mesa se cerró. Tus fichas volvieron a tu saldo.',
    replaced: 'Abriste la mesa en otro dispositivo.',
    leaveConfirm: 'Si sales ahora, te retiras de esta mano. ¿Salir?',
    leftWith: (n: string) => `Te levantaste con ${n} fichas`,
    waitingFor: (name: string) => `Esperando a ${name}…`,
    allInConfirm: 'Toca de nuevo para ir con todo',
    welcomeChips: 'Te damos 10.000 fichas al entrar',
    offline: 'Sin conexión',
    waitingGeneric: 'Esperando…',
    blinds: (sb: string, bb: string) => `Ciegas ${sb}/${bb}`,
    balanceA11y: (n: string) => `Tu saldo: ${n} fichas`,
    menu: 'Menú de la mesa',
    menuTitle: 'Mesa',
    cancel: 'Cancelar',
    retry: 'Reintentar',
    backToMenu: 'Volver al menú',
    findAnother: 'Buscar otra mesa',
    leaveTable: 'Salir de la mesa',
    sitOut: 'Sentarme fuera',
    sitIn: 'Volver a la mesa',
    leave: 'Salir',
    emptySeat: 'Libre',
    allInTag: 'TODO',
    sittingOutTag: 'Fuera',
    pot: (n: string) => `Bote ${n}`,
    sidePot: (n: string) => `Lateral ${n}`,
    wins: (name: string, n: string) => `${name} gana ${n}`,
    you: 'Tú',
    winningCardA11y: 'carta ganadora',
    amountA11y: 'Monto',
    decrease: 'Bajar monto',
    increase: 'Subir monto',
    seatA11y: {
      chips: (name: string, n: string) => `${name}, ${n} fichas`,
      turn: 'su turno',
      folded: 'se retiró',
      allIn: 'todo adentro',
      sittingOut: 'sentado fuera',
      disconnected: 'desconectado',
      wins: (n: string) => `gana ${n}`,
      empty: 'Asiento libre',
      button: 'botón',
    },
    actions: {
      fold: 'Retirarse',
      check: 'Pasar',
      call: 'Pagar',
      callAmount: (n: string) => `Pagar ${n}`,
      bet: 'Apostar',
      raise: 'Subir',
      allIn: 'Todo',
      callAllIn: (n: string) => `Pagar todo (${n})`,
      raiseTo: (n: string) => `Subir a ${n}`,
      betAmount: (n: string) => `Apostar ${n}`,
    },
    quick: { min: 'Mín', halfPot: '½ bote', pot: 'Bote', allIn: 'Todo' },
    /** Hold'em hand names at showdown (the roguelike uses HAND_NAMES). */
    handNames: {
      high_card: 'Carta alta',
      pair: 'Pareja',
      two_pair: 'Doble pareja',
      three_of_a_kind: 'Trío',
      straight: 'Escalera',
      flush: 'Color',
      full_house: 'Full',
      four_of_a_kind: 'Póker',
      straight_flush: 'Escalera de color',
    } satisfies Record<HandCategory, string>,
    royalFlush: 'Escalera real',
  },
  modes: {
    weekly: 'Retos semanales',
    weeklyHelp: 'Misma semilla para todos. Se renuevan el lunes en UTC.',
    weeklyPlay: 'Jugar reto',
    weeklyBest: (score: string) => `Mejor mano esta semana: ${score}`,
    weeklyChallenges: {
      one_hand: {
        title: 'Una sola mano',
        rule: 'Una sola mano por ciega, dos descartes extra y objetivos reducidos.',
      },
      seal_fair: {
        title: 'Feria de Sellos',
        rule: 'Empiezas con uno de los cuatro sellos en una de cada cuatro cartas.',
      },
    },
    title: 'Más modos',
    daily: 'Desafío diario',
    dailyHelp: 'La misma semilla para todos y un solo intento. Cambia a medianoche UTC.',
    dailyDeck: (name: string) => `Mazo de hoy: ${name}`,
    dailyStart: 'Jugar el de hoy',
    dailyWon: (best: string) => `¡Lo ganaste! Mejor mano: ${best}. Mañana hay otro.`,
    dailyDone: (ante: number, best: string) =>
      `Llegaste al nivel ${ante}. Mejor mano: ${best}. Mañana hay otro.`,
    replaces: 'Empezar aquí reemplaza tu run en curso.',
    deck: 'Mazo',
    difficulty: 'Dificultad',
    start: 'Empezar',
    back: 'Volver',
  },
  seed: {
    title: 'Jugar con semilla',
    label: 'Semilla',
    placeholder: 'LUNA-42',
    help: 'La misma semilla, con el mismo mazo y dificultad, da siempre la misma partida. Si pegas una semilla copiada, se eligen solos.',
    start: 'Empezar',
    empty: 'Escribe una semilla para empezar.',
    back: 'Volver',
  },
  game: {
    imprintTitle: 'Imprenta Clandestina',
    imprintHelp: 'Elige una carta de la mano ganadora para añadir una copia con su mejora y sello.',
    imprintSkip: 'Seguir sin copiar',
    level: (ante: number) => `Nivel ${ante}`,
    blind: { small: 'Ciega chica', big: 'Ciega grande', boss: 'Jefe' },
    of: (target: string) => `de ${target}`,
    scoreA11y: (score: string, target: string) => `Puntaje ${score} de ${target}`,
    multiplierChain: 'Cadena de multiplicadores',
    newRecord: 'Nuevo récord',
    billionRecord: 'Primeros mil millones',
    pickCards: 'Elige hasta 5 cartas',
    handLabel: 'Tu mano',
    levelShort: (n: number) => `nv ${n}`,
    chips: 'fichas',
    mult: 'mult',
    times: '×',
    previewA11y: (hand: string, chips: string, mult: string) =>
      `${hand}, ${chips} fichas por ${mult} de multiplicador`,
    deck: (n: number) => `Mazo ${n}`,
    sortRank: 'Valor',
    sortSuit: 'Palo',
    sortLabel: 'Ordenar la mano',
    play: 'Jugar mano',
    discard: 'Descartar',
    copying: (name: string) => `Ahora copia a ${name}`,
    copyingNobody: 'Ahora no copia a nadie. Prueba a moverlo.',
    playLimit: (max: number) => `Solo puedes jugar ${max} cartas`,
    noDiscards: 'Sin descartes',
    handsLeftA11y: (n: number) => `${n} manos restantes`,
    discardsLeftA11y: (n: number) => `${n} descartes restantes`,
    emptySlot: 'Espacio vacío',
    jokersLabel: 'Comodines',
    reorderHint: 'Mantén presionado y arrastra para cambiar el orden',
    skip: 'Toca para saltar',
    handLevels: 'Niveles de mano',
    close: 'Cerrar',
    abandon: 'Abandonar run',
    abandonConfirm: 'Toca otra vez para abandonar',
    debuffed: 'No puntúa por el jefe',
    lastChanceGranted: 'Tiempo Prestado te dio una mano extra.',
  },
  rarity: {
    detail: (name: string) => `Rareza: ${name}`,
    a11y: (name: string) => `rareza ${name}`,
  },
  editions: {
    label: 'Edición',
    a11y: (name: string) => `edición ${name}`,
    detail: (name: string, description: string) => `Edición ${name}: ${description}`,
  },
  score: {
    /** Prefix of a step that plays a card (or its effects) again. */
    again: '↻',
  },
  roundWon: {
    title: 'Ciega superada',
    reward: 'Recompensa de la ciega',
    handsLeft: (n: number) => `Manos sobrantes (${n})`,
    interest: 'Interés por ahorro',
    jokers: 'Comodines',
    studies: (names: string) => `Tu Sello de Estudio te dio: ${names}`,
    total: 'Total',
    toShop: 'Ir a la tienda',
  },
  shop: {
    midnightPass: 'Pase de Medianoche',
    midnightReady: 'Ganaste en una mano después de saltar una ciega. Elige un legendario.',
    midnightOpen: 'Canjear pase',
    midnightNoChoices: 'El pase queda guardado hasta que haya un legendario disponible.',
    title: 'Tienda',
    jokers: 'Comodines',
    consumables: 'Consumibles',
    buy: (price: number) => `Comprar $${price}`,
    bought: 'Comprado',
    missing: (n: number) => `Te faltan $${n}`,
    full: 'Comodines llenos',
    fullConsumables: 'Espacios llenos',
    reroll: (price: number) => `Renovar $${price}`,
    sell: (price: number) => `Vender $${price}`,
    sellConfirm: (price: number) => `Sí, vender $${price}`,
    sellHint: 'Toca otra vez para venderlo.',
    next: 'Siguiente ciega',
    nextBoss: (boss: string) => `Siguiente: ${boss}`,
    yourJokers: 'Tus comodines',
    yourConsumables: 'Tus consumibles',
    packs: 'Sobres · se abren al comprarlos',
    voucher: 'Vale · mejora permanente',
    vouchersOwned: (n: number) => `Tus vales · ${n}`,
    packPick: (size: number, picks: number) => `Elige ${picks} de ${size}`,
    free: 'Gratis',
    freeRerolls: (n: number) => `Renovar gratis (${n})`,
    buyA11y: (name: string, price: number) => `Comprar ${name} por $${price}`,
    noJokerSlot: 'Sin espacio: toca un comodín tuyo y véndelo',
    noConsumableSlot: 'Sin espacio: usa o vende un consumible',
    rerollScope: 'Solo cambia comodines y consumibles',
    voucherBought: (short: string) => `Vale comprado: ${short}`,
  },
  blindSelect: {
    current: 'Ahora',
    upcoming: 'Después',
    past: 'Pasada',
    targetA11y: (target: string) => `Objetivo ${target}`,
    rewardA11y: (reward: string) => `Recompensa ${reward}`,
    moneyA11y: (money: string) => `Dinero ${money}`,
    skipFor: (name: string, description: string) => `Si la saltas: ${name}. ${description}`,
    handNow: (description: string, hand: string) => `${description} Ahora es: ${hand}.`,
    skipCost: 'Saltar te deja sin la recompensa y sin la tienda de esta ciega.',
    skip: 'Saltar ciega',
    skipConfirm: 'Confirmar: saltar ciega',
    play: 'Jugar ciega',
    tagWon: (name: string) => `Etiqueta: ${name}`,
    pending: 'Etiquetas por usar',
  },
  packs: {
    pick: (n: number, left: number) => (n === left ? `Elige ${n}` : `Elige ${n} (quedan ${left})`),
    cardNote: 'Las cartas que elijas se añaden a tu mazo.',
    taken: 'Elegido',
    pickHint: 'Toca para elegir',
    legendaryReveal: 'Comodín legendario',
    skip: 'Saltar sobre',
    skipConfirm: 'Confirmar: saltar sin elegir',
    skipRest: 'Saltar el resto',
    added: (name: string) => `Añadido: ${name}`,
    cardAdded: (label: string) => `Se añadió a tu mazo: ${label}`,
    cardItem: (rank: string, suit: string) => `${rank} de ${suit}`,
    errors: {
      noJokerSlot: 'Ya no tienes espacio para otro comodín. Puedes saltar el resto del sobre.',
      noConsumableSlot:
        'Ya no tienes espacio para otro consumible. Puedes saltar el resto del sobre.',
      generic: 'No se pudo elegir. Inténtalo de nuevo.',
    },
  },
  consumables: {
    trayLabel: 'Consumibles',
    emptySlot: 'Espacio de consumible vacío',
    emptyShort: 'Vacío',
    emptyWide: 'Espacio libre',
    slotHint: 'Toca para ver opciones',
    slotInactiveHint: 'No disponible mientras se cuenta el puntaje',
    use: 'Usar',
    onlyInBlind: 'Úsalo durante una ciega',
    targetsInfo: (min: number, max: number) =>
      min === max
        ? `Se usa sobre ${max} ${max === 1 ? 'carta' : 'cartas'} de tu mano.`
        : `Se usa sobre ${min} a ${max} cartas de tu mano.`,
    whereAny: 'Se usa en la tienda o en una ciega',
    whereBlind: 'Se usa durante una ciega',
    used: (name: string) => `Usaste ${name}`,
    studyUsed: (hand: string, level: number) => `${hand} sube al nivel ${level}`,
    sold: (n: number) => `Vendido por $${n}`,
    targeting: {
      pick: pickCards,
      limit: (max: number) => `Solo puedes elegir ${max}`,
      minHint: (min: number) => `Elige al menos ${min} ${min === 1 ? 'carta' : 'cartas'}`,
      panelA11y: (name: string, n: number, max: number) =>
        `Usando ${name}, ${n} de ${max} cartas elegidas`,
      apply: 'Aplicar',
      cancel: 'Cancelar',
      destroyWarning: 'Se destruyen para siempre.',
      confirmDestroy: 'Confirmar: destruir',
    },
    errors: {
      noSlot: 'No hay espacio para otro consumible',
      pickBetween: pickCards,
      invalidCards: 'Esas cartas no sirven para esto. Prueba con otras.',
      elevateAce: 'El As ya no puede subir.',
      scrapMin: (n: number) => `Tu mazo no puede tener menos de ${n} cartas.`,
      wouldEmptyHand: 'Te quedarías sin cartas en la mano.',
      invalidConsumable: 'Ese consumible ya no está disponible.',
      invalidPhase: 'Úsalo durante una ciega',
      generic: 'No se pudo usar. Inténtalo de nuevo.',
    },
    deck: {
      title: 'Tu mazo',
      open: 'Ver mazo',
      openA11y: (n: number) => `Ver mazo, ${n} cartas`,
      total: (n: number) => `${n} cartas`,
      drawLeft: (n: number) => `${n} por robar`,
      emptySuit: 'Sin cartas',
      legend: 'Etiqueta rellena: actúa al puntuar. Con contorno: actúa en tu mano.',
      drawnLegend: 'Borde punteado: ya salió del mazo.',
      drawnA11y: (list: string) => `Ya salieron: ${list}`,
      suitA11y: (suit: string, n: number, list: string) => `${suit}: ${n} cartas. ${list}`,
    },
  },
  runOver: {
    won: '¡Run ganada!',
    lost: 'Fin de la run',
    endless: 'Seguir en infinito',
    endlessOver: 'Fin del infinito',
    reached: (ante: number) => `Llegaste al nivel ${ante}`,
    bestHand: 'Mejor mano',
    seed: 'Semilla',
    copySeed: 'Copiar semilla',
    copied: 'Semilla copiada',
    newRun: 'Nueva run',
    replaySeed: 'Repetir semilla',
    home: 'Inicio',
  },
} as const;

/** Starting decks and difficulties, by id. The numbers live in the engine (roguelike/modes.ts). */
export const DECK_TEXTS: Record<string, { name: string; description: string }> = {
  classic: { name: 'Clásico', description: 'Las 52 cartas de siempre.' },
  short: { name: 'Baraja Corta', description: '40 cartas: sin 2, 3 ni 4. Un descarte menos.' },
  savings: {
    name: 'Alcancía',
    description:
      'Empiezas con $12 más y ganas hasta $1 más de interés. Una carta menos en la mano.',
  },
  toolbox: {
    name: 'Caja de Herramientas',
    description: 'Un espacio y una oferta más de consumibles. Un descarte menos.',
  },
  big_cast: {
    name: 'Gran Elenco',
    description: 'Un espacio más de comodín y $6 más al empezar. Una mano menos.',
  },
};

export const DIFFICULTY_TEXTS: Record<string, { name: string; description: string }> = {
  normal: { name: 'Normal', description: 'Los objetivos de siempre.' },
  hard: { name: 'Difícil', description: 'Objetivos 30 % más altos.' },
  harder: {
    name: 'Muy difícil',
    description: 'Objetivos 30 % más altos y la ciega chica no paga.',
  },
  extreme: {
    name: 'Extrema',
    description: 'Objetivos 60 % más altos, la ciega chica no paga y un descarte menos.',
  },
};

export const HAND_NAMES: Record<RunHand, string> = {
  high_card: 'Carta alta',
  pair: 'Par',
  two_pair: 'Doble par',
  three_of_a_kind: 'Trío',
  straight: 'Escalera',
  flush: 'Color',
  full_house: 'Full',
  four_of_a_kind: 'Póker',
  straight_flush: 'Escalera de color',
  five_of_a_kind: 'Repóker',
  flush_house: 'Full de color',
  flush_five: 'Repóker de color',
};

/** One example per hand, for the help screen. */
export const HAND_EXAMPLES: Record<RunHand, string> = {
  high_card: 'A♠︎',
  pair: '8♣︎ 8♥︎',
  two_pair: 'K♠︎ K♦︎ 5♥︎ 5♣︎',
  three_of_a_kind: '7♠︎ 7♥︎ 7♦︎',
  straight: '5♣︎ 6♦︎ 7♠︎ 8♥︎ 9♣︎',
  flush: '2♥︎ 6♥︎ 9♥︎ J♥︎ K♥︎',
  full_house: 'Q♠︎ Q♥︎ Q♦︎ 4♣︎ 4♠︎',
  four_of_a_kind: '9♠︎ 9♥︎ 9♦︎ 9♣︎',
  straight_flush: '6♠︎ 7♠︎ 8♠︎ 9♠︎ 10♠︎',
  five_of_a_kind: '9♠︎ 9♥︎ 9♦︎ 9♣︎ 9♠︎',
  flush_house: 'Q♥︎ Q♥︎ Q♥︎ 4♥︎ 4♥︎',
  flush_five: '9♠︎ 9♠︎ 9♠︎ 9♠︎ 9♠︎',
};

export type TutorialStepId =
  | 'goal'
  | 'pickPair'
  | 'chipsMult'
  | 'playPair'
  | 'notEnough'
  | 'pickJunk'
  | 'discard'
  | 'pickFlush'
  | 'playFlush'
  | 'reward'
  | 'buyJoker'
  | 'done';

export const TUTORIAL_TEXTS: Record<TutorialStepId, string> = {
  goal: 'Cada ciega pide un puntaje. Aquí necesitas 250 puntos, y los consigues jugando manos de póker.',
  pickPair: 'Tienes dos ochos: eso es un par. Tócalos para elegirlos.',
  chipsMult:
    'Cada mano vale fichas × mult. Al jugarla, cada carta que puntúa suma además sus propias fichas.',
  playPair: 'Juega la mano para ver cuánto suma.',
  notEnough:
    'Sumaste 56: todavía falta. Mira tus picas (♠︎): con cinco del mismo palo tendrías un color, que vale mucho más.',
  pickJunk: 'Elige las cuatro cartas que no son picas para cambiarlas.',
  discard:
    'Descártalas y robarás otras cuatro. Descartar no gasta manos, pero tienes pocos descartes.',
  pickFlush: '¡Salió la quinta pica! Elige las cinco.',
  playFlush: 'Juega tu color.',
  reward:
    '¡Superaste la ciega! Ganas dinero por la ciega y por cada mano que te sobró. Se gasta en la tienda.',
  buyJoker: 'Los comodines son la clave: su efecto se aplica en todas tus manos. Compra este.',
  done: 'Listo, ya sabes lo básico. Los objetivos suben en cada ciega y el jefe trae una regla que estorba, así que busca comodines que se ayuden entre sí. Si tienes dudas, toca el botón «?».',
};

/** The help screen: short definitions, in the order a new player meets each thing. */
export const HELP_SECTIONS: readonly {
  readonly id: string;
  readonly title: string;
  readonly items: readonly { readonly term?: string; readonly text: string }[];
}[] = [
  {
    id: 'goal',
    title: 'Objetivo',
    items: [
      { text: 'Supera el puntaje de cada ciega antes de quedarte sin manos. Hay 8 niveles.' },
      { text: 'Cada nivel tiene una ciega chica, una grande y un jefe con una regla que estorba.' },
    ],
  },
  {
    id: 'turn',
    title: 'En cada ciega',
    items: [
      { term: 'Jugar mano', text: 'elige de 1 a 5 cartas. Suman puntos y gastan una mano.' },
      { term: 'Descartar', text: 'cambia hasta 5 cartas por otras. Gasta un descarte.' },
      {
        term: 'Puntaje',
        text: 'fichas × mult. Primero suman las cartas que forman la mano y después los comodines, de izquierda a derecha.',
      },
    ],
  },
  {
    id: 'hands',
    title: 'Las manos',
    items: [
      { text: 'Fichas × mult de cada mano en el nivel 1. Los estudios suben su nivel.' },
      {
        term: 'Manos secretas',
        text: 'hay tres que un mazo normal no puede formar. Aparecen aquí cuando las juegas.',
      },
    ],
  },
  {
    id: 'modes',
    title: 'Más modos',
    items: [
      { term: 'Desafío diario', text: 'una run igual para todos, con un solo intento al día.' },
      { term: 'Mazos', text: 'cada uno te da algo y te quita algo durante toda la run.' },
      { term: 'Dificultad', text: 'objetivos más altos y menos ayudas.' },
      { term: 'Infinito', text: 'al ganar puedes seguir jugando: los objetivos crecen sin parar.' },
    ],
  },
  {
    id: 'shop',
    title: 'La tienda',
    items: [
      {
        term: 'Comodines',
        text: 'su efecto dura mientras los tengas. Puedes ordenarlos y venderlos.',
      },
      {
        term: 'Consumibles',
        text: 'se usan una vez: suben una mano de nivel o cambian tus cartas.',
      },
      { term: 'Sobres', text: 'se abren al comprarlos y eliges una opción.' },
      {
        term: 'Sellos',
        text: 'una carta puede llevar uno, además de su mejora. Se ponen con un lacre.',
      },
      { term: 'Vales', text: 'mejoras para toda la run.' },
      {
        term: 'Interés',
        text: 'al superar una ciega ganas $1 por cada $5 que tengas, hasta un máximo.',
      },
    ],
  },
  {
    id: 'skip',
    title: 'Saltar ciegas',
    items: [
      {
        text: 'Puedes saltar la chica y la grande a cambio de una etiqueta, pero pierdes su recompensa y su tienda. El jefe no se salta.',
      },
    ],
  },
  {
    id: 'table',
    title: 'Modo Mesa',
    items: [
      {
        text: "Es Texas Hold'em sin límite: ganas con la mejor mano de cinco cartas o si todos se retiran.",
      },
      { text: 'Las fichas son virtuales. No se compran, no se cambian por dinero ni por premios.' },
    ],
  },
];

export const SUIT_NAMES: Record<Suit, string> = {
  s: 'picas',
  h: 'corazones',
  d: 'diamantes',
  c: 'tréboles',
};
export const SUIT_SYMBOLS: Record<Suit, string> = { s: '♠︎', h: '♥︎', d: '♦︎', c: '♣︎' };
export const RANK_LABELS: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};
export const RANK_NAMES: Record<Rank, string> = {
  2: 'Dos',
  3: 'Tres',
  4: 'Cuatro',
  5: 'Cinco',
  6: 'Seis',
  7: 'Siete',
  8: 'Ocho',
  9: 'Nueve',
  10: 'Diez',
  11: 'Jota',
  12: 'Reina',
  13: 'Rey',
  14: 'As',
};

/** Joker names and effects (ids come from the engine content). */
export const JOKER_TEXTS: Record<string, { name: string; short: string; description: string }> = {
  ...FAIR_JOKER_TEXTS,
  ember: { name: 'Brasa', short: '+4 mult', description: '+4 mult.' },
  prism: { name: 'Prisma', short: '×1,5', description: '×1,5 mult.' },
  stubborn_heart: {
    name: 'Corazón Terco',
    short: '♥︎ +3',
    description: '+3 mult por cada ♥︎ que puntúa.',
  },
  veteran: {
    name: 'Veterano',
    short: '+1/mano',
    description: '+1 mult por cada mano jugada desde que lo compraste.',
  },
  piggy_bank: { name: 'Alcancía', short: '+$3', description: '+$3 al superar cada ciega.' },
  spade_leaf: {
    name: 'Hoja de Pica',
    short: '♠︎ +25',
    description: '+25 fichas por cada ♠︎ que puntúa.',
  },
  rough_diamond: {
    name: 'Diamante en Bruto',
    short: '♦︎ +$1',
    description: '+$1 por cada ♦︎ que puntúa.',
  },
  old_clover: {
    name: 'Trébol Viejo',
    short: '♣︎ +3',
    description: '+3 mult por cada ♣︎ que puntúa.',
  },
  happy_couple: {
    name: 'Pareja Feliz',
    short: 'Par +8',
    description: '+8 mult si la mano tiene un par.',
  },
  spiral_stair: {
    name: 'Escalera de Caracol',
    short: 'Esc +80',
    description: '+80 fichas si juegas una escalera.',
  },
  fan: { name: 'Abanico', short: 'Color +60', description: '+60 fichas si juegas un color.' },
  dynamic_trio: {
    name: 'Trío Dinámico',
    short: 'Trío ×2',
    description: '×2 mult con trío, full o póker.',
  },
  minimalist: {
    name: 'Minimalista',
    short: '≤3 +12',
    description: '+12 mult si juegas 3 cartas o menos.',
  },
  steady_hand: {
    name: 'Mano Firme',
    short: 'Mano +2',
    description: '+2 mult por cada carta que queda en tu mano.',
  },
  wise_discard: {
    name: 'Descarte Sabio',
    short: '+3/desc.',
    description: 'Gana +3 fichas por cada carta descartada y las suma a cada mano.',
  },
  saver: { name: 'Ahorrista', short: '$5 → +1', description: '+1 mult por cada $5 que tengas.' },
  last_breath: {
    name: 'Último Aliento',
    short: 'Última ×3',
    description: '×3 mult en la última mano de la ronda.',
  },
  ace_sleeve: {
    name: 'As Bajo la Manga',
    short: 'A +20 +4',
    description: 'Cada As que puntúa da +20 fichas y +4 mult.',
  },
  figurine: {
    name: 'Figurín',
    short: 'J Q K +3',
    description: 'Cada figura (J, Q, K) que puntúa da +3 mult.',
  },
  tip_jar: {
    name: 'Propina',
    short: '+$1/mano',
    description: '+$1 por cada mano sobrante al superar una ciega.',
  },
  court_echo: {
    name: 'Eco de la Corte',
    short: 'J Q K ↻',
    description: 'Cada figura (J, Q, K) que puntúa se juega una vez más.',
  },
  first_encore: {
    name: 'Primer Bis',
    short: '1.ª ↻',
    description: 'La primera carta que puntúa se juega una vez más.',
  },
  last_encore: {
    name: 'Último Bis',
    short: 'Últ. ↻',
    description: 'La última carta que puntúa se juega una vez más.',
  },
  heart_echo: {
    name: 'Eco del Corazón',
    short: '♥︎ ↻',
    description: 'Cada ♥︎ que puntúa se juega una vez más.',
  },
  lucky_coin: {
    name: 'Moneda de la Suerte',
    short: '1/4 +$4',
    description: 'Una de cada 4 manos da +$4.',
  },
  loaded_die: {
    name: 'Dado Cargado',
    short: '1/8 ×2',
    description: 'Una de cada 8 manos multiplica ×2 el mult.',
  },
  spark: {
    name: 'Chispa',
    short: '1/3 +3',
    description: 'Cada carta que puntúa tiene 1 de 3 de dar +3 mult.',
  },
  crowd: {
    name: 'Multitud',
    short: '+2/com.',
    description: '+2 mult por cada comodín que tienes.',
  },
  thin_deck: {
    name: 'Mazo Fino',
    short: 'mazo −',
    description: '+1 mult por cada 2 cartas que le faltan al mazo para llegar a 52.',
  },
  student: {
    name: 'Estudioso',
    short: '+15/niv.',
    description: '+15 fichas por cada nivel de la mano por encima de 1.',
  },
  first_light: {
    name: 'Primera Luz',
    short: '+1 mano',
    description: '+1 mano en la ciega pequeña.',
  },
  boss_hunter: {
    name: 'Cazajefes',
    short: '+10 jefe',
    description: '+10 mult en la ciega del jefe.',
  },
  rising_tide: {
    name: 'Marea Creciente',
    short: '+2/nivel',
    description: '+2 mult por cada nivel en el que vas.',
  },
  big_tip: {
    name: 'Gran Propina',
    short: '+$3',
    description: '+$3 al ganar una ciega grande.',
  },
  extra_pocket: {
    name: 'Bolsillo Hondo',
    short: '+1 carta',
    description: '+1 carta en la mano en cada ciega.',
  },
  boss_breather: {
    name: 'Respiro',
    short: '+1 desc.',
    description: '+1 descarte en la ciega del jefe.',
  },
  ensemble: {
    name: 'Conjunto',
    short: '×+0,15/c.',
    description: 'Multiplica el mult por 1 + 0,15 por cada otro comodín (con al menos 2).',
  },
  level_scholar: {
    name: 'Erudito',
    short: '×+0,1/nv.',
    description: 'Multiplica el mult por 1 + 0,1 por cada nivel de la mano por encima de 1.',
  },
  snowball: {
    name: 'Bola de Nieve',
    short: '+1/ronda',
    description: 'Gana +1 mult por cada ronda ganada y lo suma a cada mano.',
  },
  full_hand: {
    name: 'Mano Llena',
    short: '5c +30',
    description: '+30 fichas si juegas 5 cartas.',
  },
  low_roller: {
    name: 'Cartas Bajas',
    short: '≤6 +4',
    description: 'Cada carta de 6 o menos que puntúa da +4 mult.',
  },
  echo_ace: {
    name: 'Eco del As',
    short: 'A ↻',
    description: 'Cada as que puntúa se juega una vez más.',
  },
  grand_prism: { name: 'Prisma Mayor', short: '×1,75', description: '×1,75 mult.' },
  banker: {
    name: 'Banquero',
    short: '×/$10',
    description: 'Multiplica el mult por 1 + 0,2 por cada $10 que tienes (desde $10).',
  },
  foursome: {
    name: 'Cuarteto',
    short: 'póker ×4',
    description: '×4 mult con póker o escalera de color.',
  },
  twin_echo: {
    name: 'Doble Eco',
    short: 'par ↻',
    description: 'Con pareja o doble pareja, cada carta que puntúa se juega una vez más.',
  },
  mirror: {
    name: 'Espejo',
    short: 'copia →',
    description: 'Al puntuar hace lo mismo que el comodín de su derecha.',
  },
  understudy: {
    name: 'El Suplente',
    short: 'copia 1.º',
    description: 'Al puntuar hace lo mismo que el primer comodín de la fila.',
  },
  war_chest: {
    name: 'Arca de Guerra',
    short: '+1/+1',
    description: '+1 mano y +1 descarte en la ciega del jefe.',
  },
  star_dealer: {
    name: 'Repartidor Estelar',
    short: '+1+1+1',
    description: '+1 mano, +1 descarte y +1 carta en la mano en cada ciega.',
  },
  golden_age: {
    name: 'Edad de Oro',
    short: '×/nivel',
    description: 'Multiplica el mult por 1 + 0,2 por cada nivel en el que vas.',
  },
  last_stand: {
    name: 'Última Función',
    short: '×4 fin',
    description: 'Una mano menos en cada ciega, pero ×4 mult en la última mano de la ronda.',
  },
  the_reserve: {
    name: 'La Reserva',
    short: '+15 fich.',
    description: '+15 fichas por cada carta con mejora que dejes en la mano.',
  },
  petty_cash: {
    name: 'Caja Chica',
    short: '+$2',
    description: 'Ganas $2 al vencer una ciega si te queda al menos un descarte.',
  },
  fresh_wax: {
    name: 'Lacre Fresco',
    short: '+3 mult',
    description: 'Cada carta con sello da +3 mult cada vez que puntúa, incluso si se repite.',
  },
  counterpoint: {
    name: 'Contrapunto',
    short: '+12 mult',
    description: '+12 mult si juegas un tipo de mano distinto al anterior de esta ciega.',
  },
  exact_change: {
    name: 'Cambio Exacto',
    short: '+40 fich.',
    description:
      'Si descartas exactamente dos cartas, tu próxima mano gana +40 fichas. El bono no se acumula.',
  },
  back_door: {
    name: 'Puerta Trasera',
    short: '×2 mult',
    description: 'Después de saltar una ciega, la primera mano que juegues tiene ×2 mult.',
  },
  private_auction: {
    name: 'Subasta Privada',
    short: '−$2 sobre',
    description:
      'El primer sobre que pagues en cada tienda cuesta $2 menos. El descuento no se acumula.',
  },
  borrowed_time: {
    name: 'Tiempo Prestado',
    short: '+1 mano',
    description:
      'Una vez por run, si agotas tus manos sin vencer la ciega y aún tienes cartas para jugar, recibes una mano extra.',
  },
};

/** Joker edition labels (ids come from the engine content). `short` is the label on the joker. */
export const EDITION_TEXTS: Record<string, { name: string; short: string; description: string }> = {
  foil: { name: 'Lámina', short: 'Lám.', description: '+50 fichas cada mano.' },
  holo: { name: 'Aura', short: 'Aura', description: '+10 mult cada mano.' },
  poly: { name: 'Iridiscente', short: 'Irid.', description: '×1,5 mult cada mano.' },
  ample: {
    name: 'Amplio',
    short: 'Ampl.',
    description: 'Da un espacio de comodín más mientras lo tengas.',
  },
};

/** Card seals (ids come from the engine content). */
export const SEAL_TEXTS: Record<string, { name: string; description: string }> = {
  gold: { name: 'Sello Dorado', description: '+$3 cada vez que puntúa.' },
  echo: { name: 'Sello de Eco', description: 'La carta se juega una vez más al puntuar.' },
  swap: { name: 'Sello de Cambio', description: '+$2 al descartarla.' },
  study: {
    name: 'Sello de Estudio',
    description: 'Si sigue en tu mano al ganar la ciega, recibes el estudio de la mano ganadora.',
  },
};

/** Card enhancement labels (ids come from the engine content). `short` is the 3-letter badge. */
export const ENHANCEMENT_TEXTS: Record<
  string,
  { name: string; short: string; description: string; timing: 'scored' | 'held' }
> = {
  reinforced: {
    name: 'Reforzada',
    short: 'Ref',
    timing: 'scored',
    description: '+25 fichas al puntuar.',
  },
  anchor: {
    name: 'Ancla',
    short: 'Anc',
    timing: 'held',
    description: '×1,5 mult mientras se queda en tu mano.',
  },
  charged: { name: 'Cargada', short: 'Car', timing: 'scored', description: '+4 mult al puntuar.' },
  gilded: { name: 'Dorada', short: 'Dor', timing: 'scored', description: '+$2 al puntuar.' },
  heavy: {
    name: 'Pesada',
    short: 'Pes',
    timing: 'held',
    description: '+30 fichas mientras se queda en tu mano.',
  },
  volatile: {
    name: 'Volátil',
    short: 'Vol',
    timing: 'scored',
    description: '×1,3 mult al puntuar.',
  },
  coin: {
    name: 'Moneda',
    short: 'Mon',
    timing: 'scored',
    description: '1 de 2: +20 mult al puntuar.',
  },
};

/** Names too long for a consumable slot. */
const STUDY_SHORT: Partial<Record<RunHand, string>> = {
  straight_flush: 'Esc. color',
  flush_house: 'Full color',
  flush_five: 'Rep. color',
};

/** Consumable names and effects (ids come from the engine content). `kind` groups them in the sheet. */
export const CONSUMABLE_TEXTS: Record<
  string,
  { name: string; kind: string; short: string; description: string }
> = {
  ...Object.fromEntries(
    RUN_HANDS.map((hand) => [
      `study_${hand}`,
      {
        name: `Estudio: ${HAND_NAMES[hand]}`,
        kind: 'Estudio',
        short: STUDY_SHORT[hand] ?? HAND_NAMES[hand],
        description: `Sube un nivel la mano ${HAND_NAMES[hand]}: más fichas y más mult.`,
      },
    ]),
  ),
  reinforce: {
    name: 'Refuerzo',
    kind: 'Mejora',
    short: 'Reforzada',
    description: 'Da «Reforzada» a 1 o 2 cartas: +25 fichas al puntuar.',
  },
  charge: {
    name: 'Carga',
    kind: 'Mejora',
    short: 'Cargada',
    description: 'Da «Cargada» a 1 o 2 cartas: +4 mult al puntuar.',
  },
  gild: {
    name: 'Dorado',
    kind: 'Mejora',
    short: 'Dorada',
    description: 'Da «Dorada» a 1 o 2 cartas: +$2 al puntuar.',
  },
  weigh: {
    name: 'Lastre',
    kind: 'Mejora',
    short: 'Pesada',
    description: 'Da «Pesada» a 1 o 2 cartas: +30 fichas si se quedan en tu mano.',
  },
  anchor_card: {
    name: 'Anclaje',
    kind: 'Mejora',
    short: 'Ancla',
    description: 'Da «Ancla» a 1 o 2 cartas: ×1,5 mult si se quedan en tu mano.',
  },
  volatilize: {
    name: 'Volatilizar',
    kind: 'Mejora',
    short: 'Volátil',
    description: 'Da «Volátil» a 1 o 2 cartas: ×1,3 mult al puntuar.',
  },
  paint_s: {
    name: 'Tinta de Picas',
    kind: 'Tinta',
    short: 'Picas',
    description: 'Convierte de 1 a 3 cartas en picas.',
  },
  paint_h: {
    name: 'Tinta de Corazones',
    kind: 'Tinta',
    short: 'Corazones',
    description: 'Convierte de 1 a 3 cartas en corazones.',
  },
  paint_d: {
    name: 'Tinta de Diamantes',
    kind: 'Tinta',
    short: 'Diamantes',
    description: 'Convierte de 1 a 3 cartas en diamantes.',
  },
  paint_c: {
    name: 'Tinta de Tréboles',
    kind: 'Tinta',
    short: 'Tréboles',
    description: 'Convierte de 1 a 3 cartas en tréboles.',
  },
  elevate: {
    name: 'Ascenso',
    kind: 'Ascenso',
    short: '+1 valor',
    description: 'Sube 1 valor a 1 o 2 cartas (un 9 pasa a 10). El As no sube.',
  },
  scrap: {
    name: 'Chatarra',
    kind: 'Chatarra',
    short: 'Destruir',
    description: 'Destruye 1 o 2 cartas de tu mazo para siempre.',
  },
  twin: {
    name: 'Gemelo',
    kind: 'Gemelo',
    short: 'Copiar',
    description: 'Añade a tu mazo una copia de 1 carta, con su mejora y su sello.',
  },
  ...Object.fromEntries(
    Object.entries({ gold: 'Dorado', echo: 'Eco', swap: 'Cambio', study: 'Estudio' }).map(
      ([seal, short]) => [
        `stamp_${seal}`,
        {
          name: `Lacre: ${short}`,
          kind: 'Sello',
          short: `S. ${short}`,
          description: `Pone un ${SEAL_TEXTS[seal]!.name} a 1 carta: ${SEAL_TEXTS[seal]!.description.replace(/^\D/, (c) => c.toLowerCase())}`,
        },
      ],
    ),
  ),
};

/** Joker rarity labels: the short one goes on the offer cards, the name in the detail sheet. */
export const RARITY_TEXTS: Record<string, { name: string; short: string }> = {
  common: { name: 'Común', short: 'Común' },
  uncommon: { name: 'Poco común', short: 'Poco' },
  rare: { name: 'Raro', short: 'Raro' },
  legendary: { name: 'Legendario', short: 'Leg.' },
};

export const BOSS_TEXTS: Record<string, { name: string; rule: string }> = {
  fog: { name: 'La Niebla', rule: 'Las ♠︎ no puntúan' },
  drought: { name: 'La Sequía', rule: 'Sin descartes' },
  clock: { name: 'El Reloj', rule: 'Una mano menos, un descarte más' },
  press: { name: 'La Prensa', rule: 'Una carta menos en la mano' },
  mask: { name: 'La Máscara', rule: 'Las figuras (J, Q, K) no puntúan' },
  thorn: { name: 'La Espina', rule: 'Los ♥︎ no puntúan' },
  coal: { name: 'El Carbón', rule: 'Los ♦︎ no puntúan' },
  moss: { name: 'El Musgo', rule: 'Los ♣︎ no puntúan' },
  low_tide: { name: 'La Marea Baja', rule: 'Las cartas de 2 a 6 no puntúan' },
  gag: { name: 'La Mordaza', rule: 'Solo puedes jugar 3 cartas por mano' },
  collector: { name: 'El Cobrador', rule: 'Cada mano que juegas te cuesta $1' },
  sovereign: {
    name: 'El Soberano',
    rule: 'Figuras y ases no puntúan y una carta menos en la mano',
  },
  miser: {
    name: 'El Avaro',
    rule: 'Cada mano cuesta $2, máximo 4 cartas, una mano menos y objetivo ×1,2',
  },
};

/** Pack names and descriptions (ids come from the engine content). */
export const PACK_TEXTS: Record<string, { name: string; description: string }> = {
  pack_joker: { name: 'Sobre de comodines', description: 'Comodines nuevos para tu run.' },
  pack_consumable: {
    name: 'Sobre de consumibles',
    description: 'Estudios, mejoras y más para tu inventario.',
  },
  pack_card: {
    name: 'Sobre de cartas',
    description: 'Cartas con mejora que se suman a tu mazo.',
  },
};

/** Tags won by skipping a blind (ids come from the engine content). */
export const TAG_TEXTS: Record<string, { name: string; description: string }> = {
  advance: { name: 'Adelanto', description: '+$10 al momento.' },
  masterclass: {
    name: 'Clase Magistral',
    description: 'Tu mano más jugada sube 2 niveles al momento.',
  },
  open_display: {
    name: 'Vitrina Abierta',
    description: '3 renovaciones gratis en la próxima tienda.',
  },
  half_fare: {
    name: 'Media Tarifa',
    description: 'La próxima tienda abre con todo a mitad de precio.',
  },
  cast_envelope: {
    name: 'Sobre del Elenco',
    description: 'Un sobre de comodines gratis en la próxima tienda.',
  },
  workshop_envelope: {
    name: 'Sobre del Taller',
    description: 'Un sobre de consumibles gratis en la próxima tienda.',
  },
  sealed_envelope: {
    name: 'Sobre Sellado',
    description: 'Un sobre de cartas gratis en la próxima tienda.',
  },
  artist_signature: {
    name: 'Firma del Artista',
    description: 'Un comodín de la próxima tienda trae edición sin costo extra.',
  },
  second_wind: {
    name: 'Segundo Aire',
    description: '+1 mano y +1 descarte contra el próximo jefe.',
  },
};

/** Voucher names, short effects (for the owned-vouchers pills) and descriptions. */
export const VOUCHER_TEXTS: Record<string, { name: string; short: string; description: string }> = {
  extra_hand: {
    name: 'Mano de gracia',
    short: '+1 mano',
    description: 'Una mano más en cada ciega, desde la siguiente.',
  },
  extra_discard: {
    name: 'Descarte de cortesía',
    short: '+1 descarte',
    description: 'Un descarte más en cada ciega, desde la siguiente.',
  },
  joker_slot: {
    name: 'Palco ampliado',
    short: '+1 espacio de comodín',
    description: 'Un espacio más para tus comodines.',
  },
  consumable_slot: {
    name: 'Bolsillo del chaleco',
    short: '+1 espacio de consumible',
    description: 'Un espacio más para tus consumibles.',
  },
  cheap_reroll: {
    name: 'Propina al crupier',
    short: 'Renovar −$1',
    description: 'Renovar la tienda cuesta $1 menos (mínimo $0).',
  },
  interest_cap: {
    name: 'Caja fuerte',
    short: 'Interés máx. +$1',
    description: 'Tu interés máximo por ronda sube $1.',
  },
};
