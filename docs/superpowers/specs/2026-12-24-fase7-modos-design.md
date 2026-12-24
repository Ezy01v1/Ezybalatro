# Fase 7: más modos del roguelike

Fecha: 2026-12-24 · Rama: `feat/game-modes` · Estado: implementada, **pendiente de revisión del usuario y de prueba en dispositivo**. El usuario pidió seguir con los modos que faltaban; el alcance y los números los decidió Claude a partir de los puntos 13 y 14 de `docs/design/roguelike-vs-referencia.md`, las no-metas de la Fase 5 y el desafío diario de `docs/domain-model.md`.

## Alcance

| Modo           | Qué hace                                                |
| -------------- | ------------------------------------------------------- |
| Mazos          | 5 mazos de inicio, cada uno con ventaja y desventaja    |
| Dificultad     | 4 niveles, todos abiertos desde el principio            |
| Infinito       | Al ganar se puede seguir desde el nivel 9 hasta perder  |
| Desafío diario | Misma semilla y mazo para todos, un intento por día UTC |

**Fuera de alcance:** torneos y variantes de Hold'em en la mesa (fuera del MVP), tabla de posiciones del desafío diario (necesita servidor y validar cada run repitiéndola) y desbloqueos.

## Decisiones

- **Datos, no `if`:** mazos y dificultades viven en `packages/engine/src/roguelike/modes.ts`; `buildRunConfig(mazo, dificultad)` arma la `RunConfig`. La elección se guarda en `config.setup` para poder repetirla sin arrastrar los vales comprados.
- **El guardado sigue en la versión 6:** los campos nuevos (`endless`, `config.setup`, `config.removedRanks`) son opcionales, así que no se descarta ninguna run guardada.
- **Infinito:** acción `continueEndless`, solo sobre una run ganada. Desde el nivel 9 cada objetivo es el anterior × 1,7, y ese factor sube 0,2 por nivel. Hay jefe final cada 8 niveles.
- **Estadísticas:** la run infinita ya contó como ganada; perderla o abandonarla no suma otra derrota ni rompe la racha.
- **Desafío diario:** la semilla es `DIARIO-<día UTC>` y el mazo rota. El resultado se guarda en el teléfono (`roguelike.daily`). Empezar otra run lo da por abandonado. Quien escriba esa semilla a mano solo practica: no cuenta.
- **Menú:** «Más modos» es un botón nuevo; «Jugar con semilla» se queda en el menú principal (decisión del usuario). «Nueva run» sigue empezando la run normal con un toque.

- **Compartir una semilla:** «Copiar semilla» agrega el mazo y la dificultad si no son los normales (`CONDOR-115@SHORT.HARD`), y «Jugar con semilla» los lee al pegarla o deja elegirlos (`src/game/seed.ts`).

## Balance

100 runs por fila con el bot de `pnpm sim:balance` (margen de ±9 puntos; meta de la run normal: 20–35 %). Para repetirlo: `pnpm sim:balance -- --deck short --difficulty hard`.

| Mazo (Normal)        | Victorias |     | Dificultad (Clásico) | Victorias |
| -------------------- | --------- | --- | -------------------- | --------- |
| Clásico              | 33 %      |     | Normal               | 33 %      |
| Baraja Corta         | 36 %      |     | Difícil              | 18 %      |
| Alcancía             | 31 %      |     | Muy difícil          | 15 %      |
| Caja de Herramientas | 32 %      |     | Extrema              | 3 %       |
| Gran Elenco          | 28 %      |     |                      |           |

No se midieron las combinaciones de otro mazo con otra dificultad, ni hasta dónde llega el bot en el infinito.

## Prueba pendiente (Galaxy A56)

- [ ] «Más modos» se lee bien, la opción elegida se distingue y «Empezar» queda siempre visible.
- [ ] La run usa el mazo y la dificultad elegidos, y el final de la run los nombra.
- [ ] Desafío diario: empezar, cerrar la app, continuar y terminar; luego ya no se puede repetir.
- [ ] Ganar y tocar «Seguir en infinito»: abre la tienda del nivel 9 con los comodines y el dinero.
- [ ] La pantalla de run ganada, con un botón más, cabe sin cortarse.
