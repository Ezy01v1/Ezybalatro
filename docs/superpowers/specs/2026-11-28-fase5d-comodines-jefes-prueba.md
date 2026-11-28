# Fase 5d — Prueba manual en el Galaxy A56 (más comodines y jefes)

Fecha: 2026-11-28 · Rama: `feat/phase-5d-content` · Diseño: [fase5d-comodines-jefes-design.md](2026-11-28-fase5d-comodines-jefes-design.md) · Plan: [fase5d-comodines-jefes.md](../plans/2026-11-28-fase5d-comodines-jefes.md)

Lo automático ya está verificado (lint, typecheck, tests del motor y de la app, propiedad de reproducibilidad). Esto es lo que solo se ve en el teléfono.

## Antes de empezar
- `pnpm dev:mobile` y abre en Expo Go (cable USB: ver CLAUDE.md). Empieza una run nueva: las guardadas con la versión 4 se descartan con el aviso de siempre.
- Para ver rarezas rápido: con la semilla `E2E-9` gana la primera ciega y renueva la tienda varias veces; los raros y legendarios salen poco (9 % y 1 % por oferta), así que también sirve abrir sobres de comodines.

## Rareza
1. [ ] Una oferta de comodín poco común, raro o legendario muestra un rótulo corto («Poco», «Raro», «Leg.») junto al nombre; las comunes no llevan rótulo. Ningún texto se corta a 360 px ni con el texto del sistema al 130 %.
2. [ ] El rótulo se lee aunque no distingas colores (siempre es texto).
3. [ ] Tocar un comodín tuyo abre el detalle con la línea «Rareza: …» (también para los comunes).
4. [ ] Un legendario nunca aparece dos veces en la misma oferta ni en el mismo sobre.

## Comodines nuevos
5. [ ] «Primera Luz» (+1 mano en la ciega pequeña), «Bolsillo Hondo» (+1 carta en mano), «Respiro» y «Arca de Guerra» (descarte/mano extra en el jefe): al empezar la ciega, los contadores de manos, descartes y cartas en mano reflejan el bono. (El comodín todavía no «salta» en el riel en ese momento: es deuda conocida.)
6. [ ] «Última Función» empieza con una mano menos y da ×4 en la última mano.
7. [ ] Los comodines que leen contexto («Multitud», «Mazo Fino», «Estudioso», «Marea Creciente», «Conjunto», «Erudito», «Banquero», «Edad de Oro») puntúan lo que dice su descripción (revisa un caso o dos con el marcador).
8. [ ] «Bola de Nieve» sube +1 mult cada ronda ganada; «Eco del As» y «Doble Eco» repiten cartas (el segundo paso lleva «↻»).
9. [ ] Con 6 o 7 comodines (Amplio o el vale) el riel sigue entrando en 360 px (como en la 5c).

## Jefes
10. [ ] Los jefes nuevos se anuncian con su nombre y regla (La Espina, El Carbón, El Musgo, La Marea Baja, La Mordaza, El Cobrador).
11. [ ] **La Mordaza:** se pueden seleccionar hasta 5 cartas (para descartar), pero con más de 3 el botón «Jugar mano» queda apagado y aparece «Solo puedes jugar 3 cartas».
12. [ ] **El Cobrador:** cada mano cuesta $1 (el dinero baja al jugar y nunca queda en negativo).
13. [ ] En el nivel 8 el jefe es siempre **El Soberano** (figuras y ases no puntúan, una carta menos, objetivo ×1,2) o **El Avaro** ($2 por mano, máx. 4 cartas, una mano menos); nunca un jefe regular. En los niveles 1–7 nunca salen esos dos.
14. [ ] Las cartas que no puntúan por el jefe se ven marcadas como siempre.

## Accesibilidad y Maestro
15. [ ] TalkBack lee el nombre y el efecto del comodín (conocido: puede leer el rótulo de rareza suelto, es deuda).
16. [ ] `maestro test apps/mobile/.maestro/` (flujo `roguelike-first-blind`, semilla `E2E-9`): compra `buy-0` (ahora «Propina», $4) y muestra `joker-j1`. Requiere Java 17+ en el equipo.

## Si algo se siente mal
- Rarezas muy raras o muy frecuentes: `rarityWeights` en la config (60/30/9/1).
- El simulador (1000 runs, bot de siempre) da ~3 % de victorias: bajó respecto a la 5c (7,3 %) por los dos jefes finales (El Soberano pierde 23 de 35, El Avaro 15 de 32), «La Mordaza» (94 de 375) y porque el bot compra comodines al azar entre un catálogo más grande. El rebalanceo fino va en la 5f.
