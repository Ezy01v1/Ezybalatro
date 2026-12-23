# Fases 5e, 5f y 4d — Saltar ciega, rebalanceo y pulido de la mesa (diseño y prueba)

Fecha: 2026-12-23 · Estado: implementado, **pendiente de prueba en dispositivo** · Base: [diseño de la Fase 5](2026-11-24-fase5-roguelike-profundidad-design.md) (§5e y §5f, aprobado) y [diseño de la mesa](../../design/fase4-mesa-diseno.md) (§2, aprobado)

El usuario pidió hacer estas fases el 2026-12-23. Lo marcado **[decisión de Claude]** no estaba en los diseños aprobados y falta que el usuario lo confirme.

## 1. Fase 5e: elegir o saltar la ciega

- Fase nueva `blindSelect` entre la tienda y la ciega: `leaveShop` → `blindSelect` → `startBlind` o `skipBlind`. La primera ciega de la run empieza directa **[decisión de Claude]**: antes de la primera tienda no hay nada que sopesar.
- Se saltan la chica y la grande, nunca el jefe (`CANNOT_SKIP`). Saltar deja sin recompensa y sin tienda, y da la etiqueta de esa ciega.
- Las etiquetas del nivel (`blindTags`, dos distintas) se sortean al empezarlo, en el sub-stream `rng.tag`: el jugador las ve antes de decidir y no mueven la tienda ni los sobres.
- `TagDefinition { id, effect }` es contenido como datos; el motor tiene un intérprete de operaciones y nunca mira el `id`. Las que pagan al momento se gastan al saltar; las demás esperan en `tags` a su tienda o a su jefe.

| Etiqueta | Efecto |
|---|---|
| Adelanto | +$10 al momento |
| Clase Magistral | +2 niveles a la mano más jugada (empate: la más fuerte) |
| Vitrina Abierta | 3 renovaciones gratis en la próxima tienda |
| Media Tarifa | La próxima tienda abre a mitad de precio (lo que traiga una renovación, no) |
| Sobre del Elenco / del Taller / Sellado | Un sobre gratis de comodines / consumibles / cartas |
| Firma del Artista | Un comodín de la próxima tienda trae edición sin sobreprecio |
| Segundo Aire | +1 mano y +1 descarte contra el próximo jefe |

- El guardado pasa a versión 6: una run guardada con la versión 5 se descarta con el aviso que ya existía.

## 2. Fase 5f: rebalanceo

El bot del simulador no usaba renovaciones, consumibles de carta, dos de los tres sobres ni cambiaba comodines. Con todo eso, los números de la 5d daban **73 %** de victorias (90 runs), no 3 %: el juego estaba demasiado fácil para quien usa las herramientas.

| Cambio | Antes | Ahora |
|---|---|---|
| Objetivo por nivel | 250, 650, 1500, 3500, 7000, 12500, 20000, 32000 | 250, 750, 2200, 5800, 14000, 29000, 54000, 92000 |
| El Soberano | objetivo ×1,2 | sin multiplicador |
| El Avaro | sin multiplicador | objetivo ×1,2 |
| Descarte Sabio | +4 fichas por carta | +3 |
| Conjunto | +0,2 por comodín | +0,15 |

Resultado con semillas que no se usaron para ajustar (`--seed-prefix val`, 240 runs): **25 %** saltando ciegas y **27,9 %** sin saltar; la diferencia está dentro del ruido (± 6 puntos). Meta de la Fase 5: 20–35 %. Una run ganada o perdida tiene de media 45 manos jugadas.

Límites: el bot elige siempre la jugada de más puntos, cosa que una persona no hace, pero no planea ni mira el próximo jefe. La dificultad real hay que sentirla en el teléfono. El simulador acepta `--config '{"anteTargets":[...]}'` para probar otros números sin tocar el código.

## 3. Ilustraciones y sonidos

- 50 ilustraciones vectoriales originales, una por comodín, como datos en `apps/mobile/src/components/shared/joker-drawings.ts`. Se ven en el riel, la tienda, el detalle y los sobres.
- Los 12 efectos se rehicieron con síntesis modal y ruido filtrado (`generate-sfx.mjs`), 44,1 kHz, CC0. **Nadie los ha escuchado todavía**: falta el oído del usuario.

## 4. Fase 4d: pulido de la mesa

- `turn.totalMs` en `table:update`: la barra usa la duración real del turno.
- `disconnected` en `table:update`: asientos sin conexión. Se avisa con el mismo `seq` para no invalidar una acción en vuelo. La app ahora adopta un update con el mismo `seq` (antes lo descartaba, y por eso una reconexión a una mesa quieta se quedaba en "Reconectando…").
- Al terminar la mano se resaltan las 5 cartas de la mano que ganó el bote principal y se atenúan las demás; cada ganador resalta también las suyas.
- Los dos campos son opcionales: la app nueva funciona con el servidor anterior y al revés.

## 5. Prueba manual pendiente (Galaxy A56)

- [ ] Tras la tienda aparece la elección con las tres ciegas, sus objetivos y la regla del jefe; todo cabe y se lee a 360 px.
- [ ] "Saltar ciega" pide un segundo toque; el jefe no se puede saltar.
- [ ] Adelanto y Clase Magistral pagan al momento; Vitrina Abierta, Media Tarifa, los sobres y la Firma se notan en la tienda siguiente.
- [ ] Segundo Aire suma la mano y el descarte contra el jefe.
- [ ] Cerrar la app en la elección y volver: sigue ahí, con las etiquetas por usar.
- [ ] La dificultad se siente bien en los niveles 3 a 6 y contra los dos jefes finales.
- [ ] Las ilustraciones se distinguen en el riel, también con 6 o 7 comodines; nombre y efecto no se cortan.
- [ ] Los 12 sonidos suenan bien por el altavoz y con audífonos, y ninguno molesta al repetirse.
- [ ] Mesa: con dos teléfonos, poner uno en modo avión marca su asiento y al volver se quita.
- [ ] Mesa: en un showdown se resaltan 5 cartas entre el board y la mano del ganador.
- [ ] Mesa: la barra de turno se vacía justo cuando vence el turno.
