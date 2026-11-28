# Fase 5d — Más comodines y jefes: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pasar de 27 a 50 comodines con rareza que importa (incluida la legendaria), de 5 a 13 jefes con reglas nuevas y un jefe final propio del nivel 8, con 5 extensiones pequeñas de motor.

**Architecture:** Contenido como datos en `content.ts`. Cinco extensiones pequeñas: sorteo con pesos por rareza, más campos de solo lectura en `HandContext`, hook `onBlindStart`, tres reglas de jefe más `tier`, y `pickBoss` por nivel. Sin streams de RNG nuevos. La app solo lee lo que el motor expone (la UI no calcula reglas).

**Tech Stack:** TypeScript strict, Vitest + fast-check (`packages/engine`), jest-expo + RNTL (`apps/mobile`), pnpm.

**Spec:** [2026-11-28-fase5d-comodines-jefes-design.md](../specs/2026-11-28-fase5d-comodines-jefes-design.md) (aprobada por el usuario el 2026-11-28; sus 2 preguntas abiertas quedaron con la propuesta del documento: legendarios desde el nivel 1, dos jefes finales).

## Global Constraints

- Rama `feat/phase-5d-content` (desde `main`). Commits en inglés, Conventional Commits, **sin líneas de atribución**. Añadir archivos por ruta (nunca `git add apps`: arrastra carpetas sin seguimiento).
- Las reglas viven solo en `packages/engine`; sin `if` por id en `run.ts` ni `scoring.ts`. Contenido como datos.
- Determinismo: misma semilla + mismas acciones = mismo resultado (`replayRun`). **Sin sub-stream nuevo**: pesos en `shop` y `pack`, jefes en `boss`.
- `RUN_STATE_VERSION` pasa de 4 a **5** (cambia `RunConfig`); las runs guardadas viejas se descartan.
- Textos de UI solo en `apps/mobile/src/i18n/es.ts` (es-419). Nombres originales, nada de la referencia. Sin pantallas nuevas; a 360 px, la rareza es un rótulo de texto corto (nunca solo color).
- Tras cambiar la API del motor: `pnpm build:packages` antes de correr los tests de la app (jest de la app usa `dist`).
- Heredocs con no-ASCII fallan en Bash: usar la herramienta Write para scripts y Python con `io.open(..., encoding='utf-8')`.
- Comandos: motor `pnpm --filter @naipes/engine exec vitest run <archivo>`; app `pnpm build:packages && pnpm --filter @naipes/mobile test -- <archivo>`; todo: `pnpm lint`, `pnpm typecheck`, `pnpm test:engine`, `pnpm test:mobile`.

## Rulings tomados al planificar

1. **Distribución de los 23 comodines nuevos:** 7 comunes, 8 poco comunes, 5 raros, 3 legendarios (totales: 22 / 19 / 6 / 3 = 50). El spec dejaba la distribución a este plan.
2. `BossDefinition.tier` es **opcional** (por defecto `'regular'`); si no hay jefes del `tier` pedido, `pickBoss` sortea entre todos. Así el contenido de prueba existente (jefes sin `tier`) no se rompe.
3. `handCost` se descuenta **después** de puntuar la mano (el dinero de la mano ya sumado), nunca por debajo de 0, y también en la mano que gana la ciega.
4. Con `maxCardsPlayed` la UI limita la **selección** (no distingue jugar de descartar): bajo «La Mordaza» tampoco se pueden descartar más de 3 cartas a la vez. Costo si está mal: jefe algo más duro; se anota en la prueba manual.
5. **Un legendario por sorteo:** tras sacar un comodín legendario en una oferta o en un sobre, los otros legendarios salen del grupo de ese sorteo.
6. Costos y números de §Content son el punto de partida; solo se retocan en la Task 7 con el simulador (si un comodín decide la run).

## Review Focus

1. **Sorteo con pesos:** grupo más chico que lo pedido, grupo solo de legendarios, pesos 0, comodines ya tenidos o ya ofrecidos (nunca se repiten), un solo legendario por sorteo.
2. **`onBlindStart`:** manos ≥ 1, descartes ≥ 0 y mano ≥ 1 aunque sumen deltas negativos (jefe + comodín); varios comodines apilan en orden de ranura; no se dispara fuera de `startBlind`.
3. **Reglas de jefe:** `maxCardsPlayed` en `play`, en `previewPlay` y en la selección de la app; tope mayor que el de la config no hace nada; `handCost` con dinero 0 o menor que el costo, y en la mano que gana.
4. **`pickBoss`:** solo `final` en el nivel 8 y solo `regular` antes; contenido sin `tier`; mismo número de `nextInt` por sorteo; la reproducción (`replayRun`) sigue igual.
5. **Compatibilidad:** los campos nuevos de `HandContext` no cambian la salida de los 27 comodines viejos (prueba de oro); `jokerCount` cuenta al propio comodín; cada comodín y jefe tiene texto y rareza válida.

## File Structure

- Modify `packages/engine/src/roguelike/types.ts` — `Rarity`, `HandContext` (+5 campos), `BlindStartContext`, `BlindStartEffect`, `JokerDefinition.onBlindStart`, `BossDefinition` (+4 campos).
- Modify `packages/engine/src/roguelike/scoring.ts` — `ScoreInput` (+`ante`, `blind`, `deckSize` opcionales) y construcción del contexto.
- Modify `packages/engine/src/roguelike/run.ts` — `rarityWeights`, `drawWeighted`/`drawJokers`, `startBlind` (hook y `targetMultiplier`), `play` (`maxCardsPlayed`, `handCost`), `pickBoss`, `previewPlay`, export `maxCardsPlayable`, versión 5, evento `handScored.bossCost`.
- Modify `packages/engine/src/roguelike/content.ts` — 23 comodines y 8 jefes nuevos; `tier` en los 5 jefes actuales.
- Modify `packages/engine/src/index.ts` — exportar `maxCardsPlayable` y tipos.
- Modify `packages/engine/scripts/simulate-balance.mjs` y `find-e2e-seed.mjs`.
- Tests: `run.test.ts`, `scoring.test.ts`, `content.test.ts`, `content.scoring.test.ts`, `run.property.test.ts` (motor); `content-texts-5d.test.ts`, `rarity-ui.test.tsx`, `boss-limit.test.tsx` (app).
- Modify `apps/mobile/src/i18n/es.ts`, `game/store.ts`, `components/shared/RarityTag.tsx` (nuevo), `OfferRow.tsx`/`ShopScreen.tsx`, `JokerDetailSheet.tsx`, `GameHud.tsx`.
- Docs: `CLAUDE.md`, `docs/superpowers/specs/2026-11-28-fase5d-comodines-jefes-prueba.md`.

---

### Task 1: Rareza con pesos y legendarios

**Files:**
- Modify: `packages/engine/src/roguelike/types.ts` (`Rarity`, `JokerDefinition.rarity`)
- Modify: `packages/engine/src/roguelike/run.ts` (`RunConfig`, `DEFAULT_RUN_CONFIG`, `RUN_STATE_VERSION`, `rollOffers`, `rollPackItems`)
- Test: `packages/engine/src/roguelike/run.test.ts`

**Interfaces:**
- Produces: `export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary'` (en `types.ts`, exportado vía `export type * from './roguelike/types'`); `RunConfig.rarityWeights: Readonly<Record<Rarity, number>>` con por defecto `{ common: 60, uncommon: 30, rare: 9, legendary: 1 }`; `RUN_STATE_VERSION = 5`; función interna `drawJokers(rng: Rng, pool: readonly JokerDefinition[], count: number, weights: Readonly<Record<Rarity, number>>): JokerDefinition[]` (sin repetir, un solo legendario por llamada).
- Consumes: `nextInt(rng, n)` y `SeededRng` ya usados en `run.ts`.

- [ ] **Step 1: Write the failing tests** en `run.test.ts` (bloque nuevo `describe('rarity weights')`), con contenido de prueba propio (`{ ...DEFAULT_CONTENT, jokers: [...] }`) de 4 comodines `common`, 1 `uncommon`, 1 `legendary` de relleno:
  - `drawJokers with weight 0 for a rarity never returns it` (1000 sorteos con semillas distintas: ningún `legendary` si su peso es 0).
  - `drawJokers returns distinct jokers and at most one legendary` (pool con 3 legendarios, `count: 3`, pesos solo para legendary → devuelve 1 legendario y, al no haber más candidatos con peso, no repite; length ≤ 3 sin duplicados).
  - `drawJokers with every weight 0 falls back to a uniform draw` (devuelve `count` distintos).
  - `a shop never offers a joker you own or one already on offer, and never more than one legendary` (50 semillas, `shopJokerOffers: 2`).
  - `common jokers are offered about 60 % of the time` (3000 sorteos de 1 comodín con la config por defecto sobre un pool 1 común / 1 poco común / 1 raro / 1 legendario: la fracción de comunes entre 0,55 y 0,65; la de legendarios menor que 0,03).
  - `the default config version is 5` (`createRun('v').state.version === 5` y `DEFAULT_RUN_CONFIG.rarityWeights` igual al valor por defecto).
  - `a joker pack draws with the same weights` (pack `pack_joker` con peso 0 en `common` → ningún común entre las 3 opciones).
  - Actualizar los tests existentes que afirmen `version` 4 → 5.
- [ ] **Step 2: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike/run.test.ts`. Expected: FAIL (`drawJokers`/`rarityWeights` no existen; version 4).
- [ ] **Step 3: Implement** en `types.ts` el tipo `Rarity` y `JokerDefinition.rarity: Rarity`. En `run.ts`: campo `rarityWeights` en `RunConfig` y por defecto; `RUN_STATE_VERSION = 5`; `drawJokers` (una sola `nextInt(rng, total)` por comodín sacado, recorriendo el grupo acumulando pesos; si `total <= 0` usa `nextInt(rng, pool.length)`; tras sacar un `legendary` quita del grupo los demás legendarios). Sustituir en `rollOffers` el bucle de comodines por `drawJokers(rng, pool, d.config.shopJokerOffers, d.config.rarityWeights)` y en `rollPackItems` (caso `'joker'`) `drawDistinct` por `drawJokers`. Las ediciones se siguen sorteando al final de `rollOffers`.
- [ ] **Step 4: Run** `pnpm --filter @naipes/engine exec vitest run`. Expected: PASS salvo los tests que fijan semillas/ofertas: `E2E-9` offer 0 y otros que dependan del orden de la tienda (se re-registran en la Task 7; aquí dejar anotados los que fallen, **no** tocarlos todavía salvo los de `version`).
- [ ] **Step 5: Commit** `git add packages/engine/src/roguelike/types.ts packages/engine/src/roguelike/run.ts packages/engine/src/roguelike/run.test.ts && git commit -m "feat(engine): rarity weights, legendary tier and save version 5"`

---

### Task 2: Más contexto en `HandContext`

**Files:**
- Modify: `packages/engine/src/roguelike/types.ts` (`HandContext`)
- Modify: `packages/engine/src/roguelike/scoring.ts` (`ScoreInput`, `ctx()`)
- Modify: `packages/engine/src/roguelike/run.ts` (llamada a `scoreHand` en `play`)
- Test: `packages/engine/src/roguelike/scoring.test.ts`

**Interfaces:**
- Produces: `HandContext` gana `readonly ante: number; readonly blind: BlindKind; readonly jokerCount: number; readonly deckSize: number; readonly handLevel: number;`. `ScoreInput` gana opcionales `ante?: number; blind?: BlindKind; deckSize?: number` (por defecto `1`, `'small'`, `52`). `handLevel` = `input.handLevels[handType]`; `jokerCount` = `input.jokers.length`.
- Consumes: `BlindKind` de `types.ts`; en `run.ts`: `d.ante`, `d.blind`, `d.deck.length`.

- [ ] **Step 1: Write the failing tests** en `scoring.test.ts` (contenido de prueba con un comodín que devuelve `{ chips: <valor> }` leyendo cada campo):
  - `the context carries ante, blind, deckSize, jokerCount and handLevel` (`scoreHand({ played: <un par>, held: [], jokers: [j1, j2], handLevels: {...pair: 3}, handsPlayed: 1, money: 0, ante: 5, blind: 'boss', deckSize: 40 })`: un comodín `onHandScored` registra el contexto recibido; se afirma `ante 5`, `blind 'boss'`, `deckSize 40`, `jokerCount 2`, `handLevel 3`).
  - `without the new inputs the defaults are ante 1, small blind and a 52-card deck`.
  - `golden: the 27 existing jokers score the same hand exactly as before` (mano fija de 5 cartas con los 27 comodines de `JOKERS` originales uno a uno, `rng` fijo: comparar `score`, `chips`, `mult` con constantes fijas. Es una guarda de regresión, no un test que falla primero: escribirlo y correrlo **antes** de tocar `scoring.ts`/`types.ts` para registrar los valores actuales (debe pasar), y que siga pasando tras la implementación).
  - En `run.test.ts`: `play passes the real ante, blind and deck size` (comodín de contenido de prueba que mide `ctx.ante`/`ctx.blind`/`ctx.deckSize` y lo guarda en su `state` → tras jugar en la ciega 1 pequeña: `ante 1`, `blind 'small'`, `deckSize 52`).
- [ ] **Step 2: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike/scoring.test.ts src/roguelike/run.test.ts`. Expected: FAIL (campos `undefined`).
- [ ] **Step 3: Implement** los campos en `types.ts`; en `scoring.ts` el contexto los rellena (defaults arriba); en `run.ts` `play` pasa `ante: d.ante, blind: d.blind, deckSize: d.deck.length`.
- [ ] **Step 4: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike`. Expected: PASS (misma salvedad de semillas de la Task 1).
- [ ] **Step 5: Commit** `git add packages/engine/src/roguelike/types.ts packages/engine/src/roguelike/scoring.ts packages/engine/src/roguelike/run.ts packages/engine/src/roguelike/scoring.test.ts packages/engine/src/roguelike/run.test.ts && git commit -m "feat(engine): ante, blind, deck size, joker count and hand level in the hand context"`

---

### Task 3: Hook `onBlindStart`

**Files:**
- Modify: `packages/engine/src/roguelike/types.ts`
- Modify: `packages/engine/src/roguelike/run.ts` (`startBlind`, `RunEvent` `jokerTriggered.hook`)
- Test: `packages/engine/src/roguelike/run.test.ts`

**Interfaces:**
- Produces: `export interface BlindStartContext { readonly ante: number; readonly blind: BlindKind }`; `export interface BlindStartEffect { readonly hands?: number; readonly discards?: number; readonly handSize?: number }`; `JokerDefinition.onBlindStart?(self: JokerInstance, ctx: BlindStartContext): BlindStartEffect | undefined`. El evento `jokerTriggered` admite `hook: 'onBlindStart'` y su `effect` es `Effect | BlindStartEffect` (tipo unión en el evento; la app ya ignora campos que no conoce).
- Consumes: `Effect`, `JokerInstance` (existentes).

- [ ] **Step 1: Write the failing tests** en `run.test.ts` (contenido de prueba con comodines propios, `EASY`):
  - `onBlindStart adds hands, discards and hand size for that blind only` (comodín `{hands:1, discards:2, handSize:1}`: tras `startBlind` de la 1ª ciega, `handsLeft` = config.hands+1, `discardsLeft` = config.discards+2, `handSize` = config.handSize+1; en la siguiente ciega se vuelve a aplicar y no se acumula con la anterior).
  - `onBlindStart effects stack across jokers in slot order` (dos comodines +1 mano cada uno → +2).
  - `onBlindStart never leaves fewer than 1 hand, 0 discards or 1 card, even with a boss and negative deltas` (jefe `handsDelta: -3`, comodín `{hands:-5, discards:-9, handSize:-99}` → `handsLeft 1`, `discardsLeft 0`, `handSize 1`).
  - `onBlindStart receives the ante and blind kind` (comodín que solo da +1 mano si `ante === 2 && blind === 'boss'`).
  - `the joker fires a jokerTriggered event with hook onBlindStart` y `a joker without the hook changes nothing`.
  - `onBlindStart is not called by leaving other phases` (no se llama al abrir la tienda).
- [ ] **Step 2: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike/run.test.ts -t "onBlindStart"`. Expected: FAIL.
- [ ] **Step 3: Implement** en `startBlind`: después de calcular `handsLeft`/`discardsLeft`/`handSize` con el jefe, recorrer `d.jokers` en orden llamando `def.onBlindStart?.(self, { ante: d.ante, blind: d.blind })`, sumar los deltas y emitir `jokerTriggered`; aplicar los mínimos (`Math.max(1, …)`, `Math.max(0, …)`, `Math.max(1, …)`) al final. Debe ir **antes** de `draw` (para que `handSize` cuente). No tocar el orden de los sorteos de RNG.
- [ ] **Step 4: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike`. Expected: PASS.
- [ ] **Step 5: Commit** `git add packages/engine/src/roguelike/types.ts packages/engine/src/roguelike/run.ts packages/engine/src/roguelike/run.test.ts && git commit -m "feat(engine): onBlindStart joker hook"`

---

### Task 4: Reglas de jefe, `tier` y `pickBoss` por nivel

**Files:**
- Modify: `packages/engine/src/roguelike/types.ts` (`BossDefinition`)
- Modify: `packages/engine/src/roguelike/run.ts` (`pickBoss`, `startBlind`, `play`, `previewPlay`, `RunEvent` `handScored`)
- Modify: `packages/engine/src/index.ts`
- Test: `packages/engine/src/roguelike/run.test.ts`, `packages/engine/src/roguelike/run.property.test.ts`

**Interfaces:**
- Produces: `BossDefinition` gana `readonly tier?: 'regular' | 'final'; readonly maxCardsPlayed?: number; readonly handCost?: number; readonly targetMultiplier?: number;`. `export function maxCardsPlayable(state: RunState, content?: RunContent): number` = `min(config.maxCardsPerAction, boss.maxCardsPlayed ?? Infinity)` durante la ciega del jefe, `config.maxCardsPerAction` en otro caso. El evento `handScored` gana `bossCost?: number` (solo si > 0).
- Consumes: `currentBoss`, `pickFromHand`, `roundTarget` (existentes).

- [ ] **Step 1: Write the failing tests** en `run.test.ts`:
  - `pickBoss draws regular bosses before the last ante and final bosses on it` (contenido de prueba con 2 `regular` y 2 `final`; recorrer una run con `EASY` hasta el nivel 8: en los niveles 1–7 `bossId` ∈ regulares; en el 8 ∈ finales).
  - `with no boss of the wanted tier, pickBoss draws from all of them` (jefes sin `tier` → como hoy).
  - `pickBoss uses one nextInt per draw: the boss stream advances the same either way` (`state.rng.boss` tras un sorteo es igual al de una run con la misma semilla y una lista de la misma longitud).
  - `maxCardsPlayed caps a play: INVALID_CARDS above the cap, fine at the cap` (jefe `maxCardsPlayed: 3`: jugar 4 cartas → error `INVALID_CARDS`, estado intacto; 3 → ok). `a cap above config.maxCardsPerAction changes nothing`.
  - `maxCardsPlayable reports the cap only on the boss blind` (5 en ciega pequeña, 3 en el jefe con `maxCardsPlayed: 3`).
  - `previewPlay returns null above the boss cap`.
  - `handCost takes money after scoring and never below 0` (dinero 5, `handCost: 2` → baja 2 menos lo ganado por la mano; con dinero 1 y costo 2 → 0; el evento `handScored` lleva `bossCost` real, 1 en el segundo caso); `handCost also applies to the hand that wins the blind`.
  - `targetMultiplier scales the boss target` (`target` del jefe = `roundTarget(base × blindTargetMultiplier.boss × 1.2)`); sin él, igual que hoy.
  - En `run.property.test.ts`: la propiedad de reproducibilidad existente corre también con contenido de prueba que incluya un jefe con las tres reglas nuevas.
- [ ] **Step 2: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike/run.test.ts src/roguelike/run.property.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `pickBoss` (`wanted = d.ante === d.config.antes ? 'final' : 'regular'`; `pool = bosses.filter(b => (b.tier ?? 'regular') === wanted)`; si vacío, todos; un solo `nextInt`); `startBlind` aplica `targetMultiplier` al objetivo; `play` valida `played.length <= maxCardsPlayable(d, content)` justo tras `pickFromHand` (mismo mensaje/código) y descuenta `handCost` tras sumar `result.money`; `previewPlay` usa `maxCardsPlayable`; exportar `maxCardsPlayable` y los tipos desde `index.ts`.
- [ ] **Step 4: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike`. Expected: PASS.
- [ ] **Step 5: Commit** `git add packages/engine/src/roguelike/types.ts packages/engine/src/roguelike/run.ts packages/engine/src/index.ts packages/engine/src/roguelike/run.test.ts packages/engine/src/roguelike/run.property.test.ts && git commit -m "feat(engine): boss rules (card cap, hand cost, target multiplier), tiers and per-ante boss draw"`

---

### Task 5: Contenido — 23 comodines y 8 jefes

**Files:**
- Modify: `packages/engine/src/roguelike/content.ts`
- Test: `packages/engine/src/roguelike/content.test.ts`, `packages/engine/src/roguelike/content.scoring.test.ts`, `packages/engine/src/roguelike/run.test.ts` (conteos)

**Interfaces:**
- Consumes: las extensiones de las Tasks 1–4 (`ctx.ante/blind/jokerCount/deckSize/handLevel`, `onBlindStart`, reglas de jefe, `tier`, `Rarity`).
- Produces: `JOKERS` con 50 entradas y `BOSSES` con 13 (ids únicos). Los 5 jefes actuales reciben `tier: 'regular'`.

**Comodines nuevos** (id · rareza · costo · efecto; comentario con el nombre es-419 propuesto, como el resto del archivo; el cuerpo lo escribe quien implementa):

| id (nombre) | rareza | costo | efecto |
|---|---|---|---|
| `crowd` (Multitud) | common | 5 | `onHandScored`: +2 mult por comodín que tienes (`2 × jokerCount`) |
| `thin_deck` (Mazo Fino) | common | 5 | `onHandScored`: +1 mult por cada 2 cartas que le faltan al mazo para 52 (`floor((52 − deckSize)/2)`, solo si > 0) |
| `student` (Estudioso) | common | 5 | `onHandScored`: +15 fichas por nivel de la mano por encima de 1 |
| `first_light` (Primera Luz) | common | 6 | `onBlindStart`: +1 mano en la ciega pequeña |
| `boss_hunter` (Cazajefes) | common | 5 | `onHandScored`: +10 mult en la ciega del jefe |
| `rising_tide` (Marea Creciente) | common | 5 | `onHandScored`: +2 mult por nivel (`2 × ante`) |
| `big_tip` (Gran Propina) | common | 5 | `onRoundEnd`: +$3 al ganar una ciega grande |
| `extra_pocket` (Bolsillo Hondo) | uncommon | 7 | `onBlindStart`: +1 carta en mano en cada ciega |
| `boss_breather` (Respiro) | uncommon | 6 | `onBlindStart`: +1 descarte en el jefe |
| `ensemble` (Conjunto) | uncommon | 7 | `onHandScored`: ×(1 + 0,2 × (`jokerCount` − 1)) si hay al menos 2 comodines |
| `level_scholar` (Erudito) | uncommon | 7 | `onHandScored`: ×(1 + 0,1 × (nivel − 1)) si el nivel de la mano > 1 |
| `snowball` (Bola de Nieve) | uncommon | 6 | estado `mult` empieza en 0, +1 por ronda ganada (`onRoundEnd`); `onHandScored` da `mult` si > 0 |
| `full_hand` (Mano Llena) | uncommon | 6 | `onHandScored`: +30 fichas si se juegan 5 cartas |
| `low_roller` (Cartas Bajas) | uncommon | 6 | `onCardScored`: +4 mult por carta que puntúa de valor ≤ 6 |
| `echo_ace` (Eco del As) | uncommon | 7 | `retriggers`: 1 para cada as que puntúa |
| `grand_prism` (Prisma Mayor) | rare | 10 | `onHandScored`: ×2 mult |
| `banker` (Banquero) | rare | 8 | `onHandScored`: ×(1 + 0,25 × `floor(money/10)`) si dinero ≥ 10 |
| `foursome` (Cuarteto) | rare | 8 | `onHandScored`: ×4 con póker o escalera de color |
| `twin_echo` (Doble Eco) | rare | 10 | `retriggers`: 1 por carta que puntúa con par o doble par |
| `war_chest` (Arca de Guerra) | rare | 9 | `onBlindStart`: +1 mano y +1 descarte en el jefe |
| `star_dealer` (Repartidor Estelar) | legendary | 14 | `onBlindStart`: +1 mano, +1 descarte y +1 carta en mano en cada ciega |
| `golden_age` (Edad de Oro) | legendary | 13 | `onHandScored`: ×(1 + 0,2 × `ante`) |
| `last_stand` (Última Función) | legendary | 12 | `onBlindStart`: −1 mano; `onHandScored`: ×4 en la última mano de la ronda |

**Jefes nuevos** (`id` · nombre · regla; todos con `tier` explícito):

| id | nombre | tier | regla |
|---|---|---|---|
| `thorn` | La Espina | regular | `debuffSuit: 'h'` |
| `coal` | El Carbón | regular | `debuffSuit: 'd'` |
| `moss` | El Musgo | regular | `debuffSuit: 'c'` |
| `low_tide` | La Marea Baja | regular | `debuffRanks: [2, 3, 4, 5, 6]` |
| `gag` | La Mordaza | regular | `maxCardsPlayed: 3` |
| `collector` | El Cobrador | regular | `handCost: 1` |
| `sovereign` | El Soberano | final | `debuffRanks: [11, 12, 13, 14]`, `handSizeDelta: -1`, `targetMultiplier: 1.2` |
| `miser` | El Avaro | final | `handCost: 2`, `maxCardsPlayed: 4`, `handsDelta: -1` |

- [ ] **Step 1: Write the failing tests:**
  - `content.test.ts`: `ships 50 jokers with unique ids and a valid rarity each` (22 common / 19 uncommon / 6 rare / 3 legendary); `ships 13 bosses with unique ids: 11 regular and 2 final`; `every boss has at least one rule`; `no boss other than a final one multiplies the target`; `every joker costs between 3 and 14`.
  - `content.scoring.test.ts` (un caso por familia, mano fija y `ctx` real vía `scoreHand`): `crowd` (3 comodines → +6 mult), `thin_deck` (`deckSize: 40` → +6), `student` (nivel 3 → +30 fichas; nivel 1 → nada), `boss_hunter` (solo con `blind: 'boss'`), `rising_tide` (`ante: 4` → +8), `ensemble` (1 comodín → nada; 3 → ×1,4), `level_scholar` (nivel 3 → ×1,2), `full_hand` (5 cartas → +30; 4 → nada), `low_roller` (una carta de 4 y una de 9 que puntúan → +4 mult), `echo_ace` (as que puntúa se repite; no figuras), `grand_prism` ×2, `banker` (dinero 25 → ×1,5; 9 → nada), `foursome` (póker ×4; trío nada), `twin_echo` (par repite las 2 cartas que puntúan; trío no), `snowball` (estado sube por ronda ganada vía `runReducer`, y la mano da ese mult), `golden_age` (`ante: 5` → ×2), `last_stand` (×4 con `handsLeft: 0`, nada con 1).
  - `run.test.ts`: `first_light gives +1 hand only on the small blind`, `boss_breather gives +1 discard only on the boss`, `war_chest and star_dealer stack`, `last_stand loses a hand at the start (never below 1)`, `extra_pocket gives +1 card in hand` (todos con `onBlindStart` y `EASY`); `the final boss is drawn on ante 8 with the default content` (recorrer hasta el 8, `bossId` ∈ {`sovereign`, `miser`}); `the new bosses apply their rules` (un caso por regla ya cubierto en Task 4 con contenido real: `gag` limita a 3, `collector` cobra $1, `sovereign` multiplica el objetivo). Actualizar `ships 27 jokers and 5 bosses` → 50 y 13.
- [ ] **Step 2: Run** `pnpm --filter @naipes/engine exec vitest run src/roguelike/content.test.ts src/roguelike/content.scoring.test.ts src/roguelike/run.test.ts`. Expected: FAIL (contenido ausente).
- [ ] **Step 3: Implement** los 23 comodines y 8 jefes en `content.ts` con la tabla de arriba (comentarios con el nombre es-419 como el resto; los tipos `Rarity`; `tier` en los 5 jefes viejos). Solo datos: ningún `if` por id fuera de `content.ts`.
- [ ] **Step 4: Run** `pnpm --filter @naipes/engine exec vitest run`. Expected: PASS salvo los tests de semilla fija de la Task 1 (se cierran en la Task 7).
- [ ] **Step 5: Commit** `git add packages/engine/src/roguelike/content.ts packages/engine/src/roguelike/content.test.ts packages/engine/src/roguelike/content.scoring.test.ts packages/engine/src/roguelike/run.test.ts && git commit -m "feat(engine): 23 new jokers (legendary tier), 8 new bosses and a final boss"`

---

### Task 6: App móvil — textos, rareza y límite de cartas

**Files:**
- Modify: `apps/mobile/src/i18n/es.ts` (`JOKER_TEXTS` +23, `BOSS_TEXTS` +8, `RARITY_TEXTS` nuevo, `es.rarity`)
- Create: `apps/mobile/src/components/shared/RarityTag.tsx`
- Modify: `components/roguelike/OfferRow.tsx` o `ShopScreen.tsx` (rótulo en ofertas de comodín), `JokerDetailSheet.tsx` (línea de rareza), `game/store.ts` (`toggleCard`), `components/roguelike/GameHud.tsx` (regla del jefe, ya muestra `BOSS_TEXTS[bossId].rule`)
- Test: `apps/mobile/src/__tests__/content-texts-5d.test.ts`, `rarity-ui.test.tsx`, `boss-limit.test.tsx`; actualizar `content-texts-5c.test.ts` si afirma conteos

**Interfaces:**
- Consumes: `maxCardsPlayable(state, content?)`, `Rarity`, `DEFAULT_CONTENT.jokers[].rarity`, `BOSSES` (Tasks 1–5).
- Produces: `RARITY_TEXTS: Record<string, { name: string; short: string }>` con `common: Común/Com.`, `uncommon: Poco común/Poco`, `rare: Raro/Raro`, `legendary: Legendario/Leg.`; `RarityTag({ rarity, testID })` (rótulo de texto + borde por rareza con tokens existentes: común sin acento, poco común `colors.chips`, raro `colors.mult`, legendario `colors.money`; **nunca solo color**; no se lee por separado en TalkBack, el comodín lo lee en su etiqueta de accesibilidad); testIDs `offer-rarity-<i>` y `joker-detail-rarity`.

- [ ] **Step 1: Write the failing tests:**
  - `content-texts-5d.test.ts`: todos los comodines tienen `name`, `short`, `description`; todos los jefes tienen `name` y `rule`; `JOKER_TEXTS` y `BOSS_TEXTS` no tienen claves de contenido inexistente; `RARITY_TEXTS` cubre las 4 rarezas con `short` de ≤ 6 caracteres.
  - `rarity-ui.test.tsx`: una oferta de comodín muestra su rótulo de rareza en `offer-rarity-<i>` con el texto de `RARITY_TEXTS`; el detalle del comodín muestra `joker-detail-rarity`; un comodín común **no** muestra rótulo en la oferta (para no recargar 360 px; sí en el detalle); un legendario sí en ambos.
  - `boss-limit.test.tsx`: con jefe `gag` (contenido por defecto, `bossId: 'gag'`, `blind: 'boss'`), tocar una 4ª carta devuelve `'limit'` y deja 3 seleccionadas; en la ciega pequeña se pueden seleccionar 5; con consumible que pide `targets.max` el límite sigue siendo el del consumible (comportamiento actual).
- [ ] **Step 2: Run** `pnpm build:packages && pnpm --filter @naipes/mobile test -- content-texts-5d rarity-ui boss-limit`. Expected: FAIL.
- [ ] **Step 3: Implement** textos (nombres y descripciones es-419 originales, descripción corta ≤ 1 línea a 360 px, `short` en el estilo de los existentes); `RarityTag` siguiendo el patrón de `EditionTag.tsx`; mostrarlo en ofertas de comodín no comunes y en el detalle; `toggleCard` usa `maxCardsPlayable(run)` en lugar de `run.config.maxCardsPerAction` (el consumible con `targets.max` sigue mandando). Descripciones de los jefes con la regla en una frase («Solo se pueden jugar 3 cartas», «Cada mano cuesta $1», «El objetivo es un 20 % mayor»…).
- [ ] **Step 4: Run** `pnpm build:packages && pnpm --filter @naipes/mobile test` y `pnpm lint && pnpm typecheck`. Expected: PASS y limpio.
- [ ] **Step 5: Commit** `git add apps/mobile/src/i18n/es.ts apps/mobile/src/components/shared/RarityTag.tsx apps/mobile/src/components/roguelike apps/mobile/src/game/store.ts apps/mobile/src/__tests__ && git commit -m "feat(mobile): texts for the new jokers and bosses, rarity labels and boss card cap"`

---

### Task 7: Simulador, semilla de Maestro, balance y cierre

**Files:**
- Modify: `packages/engine/scripts/simulate-balance.mjs`, `packages/engine/scripts/find-e2e-seed.mjs`
- Modify: `packages/engine/src/roguelike/run.test.ts` (tests de semilla fija), `apps/mobile/.maestro/roguelike-first-blind.yaml` (solo si `E2E-9` deja de valer)
- Modify: `CLAUDE.md`; Create: `docs/superpowers/specs/2026-11-28-fase5d-comodines-jefes-prueba.md`

**Interfaces:**
- Consumes: `maxCardsPlayable`, `scoreHand` con `ante`, `blind`, `deckSize`; `isCardDebuffed`.
- Produces: el simulador pasa `ante`/`blind`/`deckSize` a `scoreHand`, limita las combinaciones a `maxCardsPlayable(state)` y reporta, por comodín, veces ofrecido/comprado y puntaje medio de las manos con ese comodín; imprime el % de victorias y las derrotas por jefe (incluidos los finales).

- [ ] **Step 1: Write the failing check** (el "test" de esta tarea es ejecutable): `pnpm sim:balance -- --runs 300` falla hoy porque la bot ignora `maxCardsPlayable`/`handCost` y no pasa los campos nuevos; correrlo contra el contenido nuevo y anotar que las derrotas del jefe `gag`/`miser` son altas por culpa de la bot. Tests de motor que fijan semillas (`E2E-9` oferta 0, otros de la Task 1) siguen en rojo: `pnpm --filter @naipes/engine exec vitest run` → anotar los que fallan.
- [ ] **Step 2: Implement** el simulador (combinaciones limitadas por `maxCardsPlayable(state)`, campos nuevos en `scoreHand`, estadísticas por comodín y por jefe, `--json` las incluye). La política de la bot no cambia salvo respetar el tope de cartas.
- [ ] **Step 3: Run** `pnpm sim:balance -- --runs 300` y registrar en el ledger el % de victorias, la mediana de nivel, y por comodín: los 5 con mayor puntaje medio aportado. **Criterio:** ningún comodín no legendario debe subir el % de victorias de las runs donde sale en más de 15 puntos sobre el promedio; si alguno lo hace, bajar su valor o subir su costo (solo `content.ts`) y repetir una vez. Los legendarios pueden destacar, pero sin decidir la run por sí solos (misma regla con 25 puntos). Si algún jefe nuevo deja el nivel 8 imposible (0 % en 300 runs con la bot), relajar el valor del jefe (p. ej. `maxCardsPlayed: 4` en lugar de 3, `targetMultiplier` más bajo) y anotarlo como ruling.
- [ ] **Step 4: Re-register seeds.** Correr `node packages/engine/scripts/find-e2e-seed.mjs`. Si `E2E-9` sigue valiendo, solo actualizar el id/costo de la oferta 0 en los tests de semilla fija de `run.test.ts`; si no, usar la semilla que imprima y actualizar `apps/mobile/.maestro/roguelike-first-blind.yaml` (y los tests que citan `E2E-9`). Anotar en el ledger como ruling (igual que en la 5c). Luego `pnpm build:packages && pnpm test:engine && pnpm test:mobile` (todo verde).
- [ ] **Step 5: Docs y verificación final.** Escribir el checklist `…-prueba.md` (reglas de la Task 6: rótulos de rareza a 360 px y con texto al 130 %, un legendario en la tienda, `onBlindStart` visible en el riel al empezar la ciega, jefe `gag` con 3 cartas, `collector` cobrando, jefe final en el nivel 8, runs guardadas versión 4 descartadas); actualizar `CLAUDE.md` (párrafo de la 5d con pruebas pendientes en el A56, línea "Siguiente", deuda técnica nueva si la hubo: la selección limitada también al descartar con «La Mordaza»). Verificar `pnpm lint`, `pnpm typecheck`, `pnpm test:engine`, `pnpm test:mobile`, `pnpm --filter @naipes/server test:unit`. Commit: `git add packages/engine/scripts packages/engine/src apps/mobile/.maestro CLAUDE.md docs/superpowers && git commit -m "feat: balance pass, seeds and docs for phase 5d"` (si `.maestro` no cambió, git lo ignora).

---

## Self-review

- **Cobertura del spec:** §5.1.1 → T1; §5.1.2 → T2; §5.1.3 → T3; §5.1.4 y §5.1.5 → T4; §5.2 → T5; §5.3 → T6; §6 (pruebas, simulador, semilla) → T1–T7. Versión 5 → T1.
- **Consistencia de tipos:** `Rarity`, `drawJokers`, `maxCardsPlayable`, `BlindStartContext/Effect`, `bossCost` se definen en la tarea que los produce y solo se usan en las siguientes.
- **Proporción:** el contenido (23 + 8) va en tablas porque sus valores los fija el plan; los cuerpos los escribe quien implementa.
