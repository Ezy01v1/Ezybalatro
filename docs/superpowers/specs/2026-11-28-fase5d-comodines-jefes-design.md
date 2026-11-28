# Fase 5d — Más comodines y jefes (diseño)

Fecha: 2026-11-28 · Estado: **pendiente de aprobación del usuario** · Base: [fase 5, §5d](2026-11-24-fase5-roguelike-profundidad-design.md) · Rama: `feat/phase-5d-content` (desde `main`, con 4a–5c ya mergeadas)

> Lo que el usuario decidió: hacer la 5d y tocar el motor **poco** (opción B: datos más extensiones pequeñas). Todo lo marcado **[mi decisión]** lo propone Claude (el usuario delegó las decisiones finas). Nombres y números exactos de cada pieza los fija el plan y el simulador.

## 1. Intención

Hoy hay 27 comodines y 5 jefes, y con eso las runs se parecen: casi todos los comodines dan fichas, mult, ×mult o dinero, la tienda sortea todos con la misma probabilidad (la rareza es una etiqueta que ni la app muestra) y el jefe del nivel 8 es uno cualquiera de los 5. La 5d da **variedad**: unos 50 comodines con rareza que importa (incluidos legendarios), jefes con reglas distintas y un jefe final propio del nivel 8.

**Éxito:** (a) dos runs con semillas distintas arman manos de comodines de familias distintas; (b) la rareza se nota (los raros y legendarios son escasos y claramente más fuertes); (c) el nivel 8 se siente como un final, no como un jefe más; (d) ningún comodín nuevo decide la run por sí solo (lo confirma el simulador).

## 2. Metas, no-metas y anti-metas

**Metas**
- Contenido como datos en `content.ts`; las extensiones de motor son pocas, pequeñas y cada una habilita muchas piezas (no hay `if` por id).
- Determinismo intacto: misma semilla + mismas acciones = mismo resultado (`replayRun`); sin streams nuevos de RNG.
- A 360 px: la tienda no gana filas; la rareza se muestra como texto corto.

**No-metas**
- Ediciones de carta (siguen diferidas), saltar ciega y etiquetas (5e), rebalanceo fino de números (5f).
- Efectos que reescriban reglas profundas (copiar comodines, crear consumibles desde un comodín, perdonar una derrota): fuera de esta fase.
- Cambios al Modo Mesa.

**Anti-metas**
- Que un comodín legendario sea obligatorio para ganar, o que la tienda se llene de legendarios.
- Que una regla nueva de jefe haga la ciega injugable (p. ej. quitar tantas cartas que no se pueda formar mano).
- Que un cambio de motor mueva lo que ya sortean `shop`, `pack` o `score` sin querer (se admite que cambie lo que da cada semilla por el contenido nuevo, como en 5c).

## 3. Lo verificado en el código

- `JokerDefinition.rarity` es `'common' | 'uncommon' | 'rare'` y **solo hay 1 comodín raro**; `rollOffers` y los sobres sortean con probabilidad pareja (`run.ts` ~644 y `drawDistinct`). Nada en `apps/mobile` lee `rarity`.
- `Effect` = `chips | mult | xMult | money`; los hooks de ronda (`onDiscard`, `onRoundEnd`, `onShopEnter`) solo pueden dar dinero o estado. No hay hook al empezar una ciega.
- `HandContext` ya trae `handType`, cartas, `jokers`, `handsPlayed`, `handsLeft`, `discardsLeft`, `money` y `roll`; **no** trae nivel, tipo de ciega, tamaño del mazo ni cantidad de comodines.
- `BossDefinition` solo sabe: `debuffSuit`, `debuffRanks`, `handsDelta`, `discardsDelta`, `handSizeDelta`. `pickBoss` sortea de toda la lista sin mirar el nivel (`d.ante` ya está disponible ahí).
- `RunConfig` se guarda con la run: añadirle campos obliga a subir `RUN_STATE_VERSION` (4 → 5; las runs guardadas viejas se descartan, como siempre).

## 4. Enfoques

**A. Solo datos con lo que hay.** Sin riesgo, pero sin rareza real, sin condiciones nuevas y con jefes del mismo estilo. Descartado por el usuario.

**B. Datos + 5 extensiones pequeñas (elegido).** Cada extensión es corta, tiene pruebas y desbloquea varias piezas. Costo: toca `run.ts`, `scoring.ts` y `types.ts`, así que sube la versión del guardado y mueve las semillas.

**C. Motor más ambicioso** (efectos que suben nivel de mano, crean consumibles, copian comodines). Más variedad aún, pero cada efecto exige estado, eventos y UI propios. Se difiere a una fase posterior si el simulador y las pruebas en el teléfono lo piden.

## 5. Diseño (enfoque B)

### 5.1 Extensiones de motor

1. **Rareza con pesos y legendarios.** `rarity` gana `'legendary'`. `RunConfig.rarityWeights: Record<Rarity, number>` (por defecto 60 / 30 / 9 / 1 **[mi decisión]**, **por rareza**: primero se elige la rareza entre las que quedan en el grupo y luego un comodín de esa rareza al azar; el 1 sale en la tienda y en los sobres, nunca más de uno de cada tipo por oferta). `rollOffers` y los sobres de comodines usan un sorteo con pesos (`drawWeighted`) en el mismo sub-stream que hoy (`shop` / `pack`), y las exclusiones actuales (ya tenido, ya ofrecido) se mantienen. Un legendario ya comprado no vuelve a salir, como cualquier comodín.
2. **Más contexto en `HandContext`:** `ante`, `blind` (`'small' | 'big' | 'boss'`), `jokerCount`, `deckSize` y `handLevel` (nivel del tipo de mano jugada). Solo lectura: se pasan desde `play`; no cambian el orden de evaluación ni consumen azar.
3. **Hook `onBlindStart`** en `JokerDefinition`, con contexto `{ ante, blind }` y efecto `{ hands?, discards?, handSize? }` (deltas solo para esa ciega, aplicados en `startBlind` después de las reglas del jefe; manos ≥ 1, descartes ≥ 0, tamaño de mano ≥ 1). Emite el evento `jokerTriggered` con `hook: 'onBlindStart'` (la app todavía no hace «saltar» al comodín en el riel al empezar la ciega: queda como deuda; el contador de manos, descartes y cartas sí refleja el bono).
4. **Tres reglas nuevas de jefe** en `BossDefinition`: `maxCardsPlayed?: number` (tope de cartas por jugada; se valida en `pickFromHand` con el mismo error `INVALID_CARDS` y el motor expone cuántas se pueden jugar para que la UI no calcule la regla), `handCost?: number` (dinero que cuesta cada mano jugada; nunca deja el dinero bajo 0) y `targetMultiplier?: number` (multiplica el objetivo de la ciega). Más `tier: 'regular' | 'final'`.
5. **`pickBoss` por nivel:** del nivel 1 al 7 sortea entre jefes `regular`; en el nivel `config.antes` (8) entre los `final`. Mismo sub-stream `boss`, un solo `nextInt` por sorteo.

`RUN_STATE_VERSION` pasa a 5. No hay cambios en las acciones del jugador.

### 5.2 Contenido

**Comodines: de 27 a ~50 (≈23 nuevos).** Distribución objetivo **[mi decisión]**: ~10 comunes, ~8 poco comunes, ~3 raros, 2–3 legendarios (el total incluye los 27 actuales, entre ellos el único raro). Familias, con ejemplos (la lista final y los números salen del plan):
- **Escalado por contexto** (usa `jokerCount`, `deckSize`, `ante`, `handLevel`): «+mult por cada comodín que tienes», «×mult si el mazo está en su mínimo», «+fichas por nivel de la mano jugada».
- **Ciegas y jefes** (`blind`): «+mult solo contra el jefe», «+$ al empezar una ciega grande».
- **Preparación** (`onBlindStart`): «+1 mano en cada ciega pequeña», «+1 descarte en el jefe», «+1 carta en mano».
- **Acumulativos con estado** (como «Veterano»): crecen con manos jugadas, con descartes o con rondas ganadas.
- **Más combos de repetición y de suerte** con los hooks de 5c.
- **Legendarios:** efectos fuertes y raros que combinan 2 extensiones (p. ej. «×3 al empezar con una mano menos»).

**Jefes: de 5 a 13.** 5 regulares actuales + 6 regulares nuevos + **2 finales** (el nivel 8 sortea entre los 2):
- Regulares nuevos (6): un palo que no puntúa por cada uno de Corazones, Diamantes y Tréboles (3), cartas bajas que no puntúan (2–6), «La Mordaza» (`maxCardsPlayed: 3`) y «El Cobrador» (`handCost: 1`). Se descartan los que el simulador marque como injugables **[mi decisión]**.
- Finales: «El Soberano» (figuras y ases no puntúan, −1 carta en mano, `targetMultiplier` 1,2) y «El Avaro» (`handCost: 2` con tope de 4 cartas por jugada, −1 mano). Los números exactos los ajusta el simulador (5f los cierra).

### 5.3 App móvil

- **Rareza:** un rótulo de texto corto (Común, Poco común, Raro, Legendario) en las ofertas y en el detalle de comodín, reutilizando el patrón de `EditionTag` (nunca solo color); borde/tono según rareza **[mi decisión]**.
- **Jefes nuevos:** textos en `es.ts` (nombre, regla) y cambios mínimos en el encabezado de la ciega; la UI limita la selección según lo que diga el motor (`maxCardsPlayed`).
- **Textos de los ~23 comodines y 7 jefes nuevos** en `JOKER_TEXTS` y `BOSS_TEXTS`, con pruebas de que no falta ninguno (como `content-texts-5c.test.ts`).
- Sin pantallas nuevas.

## 6. Pruebas y simulador

- **Motor:** pruebas de cada extensión (pesos y que un legendario no se repite; el contexto nuevo no cambia el puntaje de comodines viejos; `onBlindStart` con sus mínimos; las 3 reglas de jefe y `pickBoss` por nivel con jefe final solo en el 8); propiedad `fast-check` de reproducibilidad actualizada.
- **Contenido:** cada comodín y jefe nuevo tiene prueba de contenido y texto; `content.scoring.test.ts` gana un caso por familia nueva.
- **Simulador:** reporta, por comodín, el puntaje medio aportado y la frecuencia con que sale; se descartan o ajustan los que decidan la run solo. La política del bot no cambia (el rebalanceo con consumibles y vales es la 5f).
- **Semilla `E2E-9` de Maestro:** se vuelve a verificar con `find-e2e-seed.mjs` (el catálogo cambia lo que ofrece la tienda; si deja de valer se registra el cambio como en 5c).

## 7. Lo que queda a criterio de quien construya

Nombres definitivos en español de comodines y jefes (originales; sin nada de la referencia), costos y valores exactos (los fija el simulador), tonos visuales por rareza dentro de los tokens existentes, y qué jefes regulares nuevos se descartan por injugables.

## 8. Preguntas abiertas (del usuario)

1. ¿Te parece bien que la rareza **legendaria** pueda salir en la tienda desde el nivel 1 (probabilidad 1 %)? Alternativa: solo desde el nivel 4. **[mi decisión: desde el 1; el 1 % lo hace rarísimo y siempre es opcional]**
2. ¿Dos jefes finales (se sortea uno) o uno solo fijo? **[mi decisión: dos, para que el final no sea idéntico en todas las runs]**
