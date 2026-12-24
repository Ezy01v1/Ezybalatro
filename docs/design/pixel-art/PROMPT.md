# Rediseño en pixel art con Stitch

Encargo para diseñar todas las pantallas desde un equipo con el conector de Stitch. Decisión del usuario (2026-12-23): pixel art cercano al ambiente de Balatro, con todo el contenido original.

## Preparar el equipo

1. `git clone https://github.com/Ezy01v1/Ezybalatro.git`, o `git fetch` si ya está clonado.
2. `git switch design/pixel-art` (esta rama).
3. Para ejecutar la app: Node 24 y pnpm 10, `pnpm install` y `pnpm dev:mobile`. Para diseñar no hace falta.

Las claves no están en el repo. El servidor local funciona sin ellas con `DEV_IDENTITY=true`; en Windows (PowerShell): `$env:DEV_IDENTITY='true'; pnpm dev:server`.

## Prompt para Claude

```text
Usa el conector de Stitch para diseñar todas las pantallas de esta app. Lee
antes CLAUDE.md, apps/mobile/src/i18n/es.ts (textos reales) y
apps/mobile/src/app. No cambies código de la app todavía.

Estilo: pixel art original cercano al ambiente de Balatro, sin copiar su arte,
letras, comodines ni pantallas. Tema: feria nocturna latinoamericana. Fondo
oscuro ciruela y verde azulado, acentos dorados, 16 colores como máximo.
Vertical, 360x800, uso con una mano, botones de 48 px, buen contraste.
Letras de uso libre (por ejemplo de Google Fonts) que incluyan ñ, tildes, ¿ y ¡.

1. Crea 3 propuestas de estilo SOLO de la pantalla de partida y espera a que
   yo elija una.
2. Con la elegida, crea un sistema de diseño: colores, letras, botones,
   paneles y cartas.
3. Aplícalo por grupos y para tras cada uno para que lo revise:
   - Partida: ciega normal, jefe, conteo de puntos, elegir o saltar ciega,
     ciega superada, victoria y derrota.
   - Tienda: ofertas, sobre abierto, ficha de comodín, consumibles y mazo.
   - Menú: inicio, tutorial, ayuda, ajustes, perfil, semilla, estadísticas y
     colección.
   - Mesa: tu turno, apostar, final de mano y reconexión.
4. Diseña 6 reversos de carta, simétricos al girarlos 180 grados.
5. En la rama design/pixel-art, guarda en docs/design/pixel-art/ las capturas
   PNG, el HTML y un DESIGN.md con colores (hex), letras y su licencia,
   tamaños y espacios. Haz commit y sube la rama.
```

## Prompts sueltos para la web de Stitch

Solo si se trabaja en la web, sin Claude. Pantalla de partida:

```text
Mobile card game app, portrait, 360x800. Original pixel art style, chunky 2px
outlines, limited 16-color palette, retro arcade mood with subtle scanlines,
slow swirling dark background in deep plum and teal, gold accents. Theme: a
Latin American night fair. Original artwork, do not copy any existing game.
UI text in Spanish. Screen: poker roguelike round. "Nivel 1 · Ciega chica",
"$4", score "56 de 250", 5 joker slots, hand preview "Color 40 × 4", fan of 8
cards, buttons "Descartar 3" and "Jugar mano 4". Readable, 48px touch targets.
```

Reversos de carta:

```text
6 pixel art playing card backs, 5:7 ratio, 64x90 pixel grid, 4 colors each,
symmetrical when rotated 180 degrees, thin border, no text. Motifs:
hummingbird, jaguar, moon and sun, marigold, rooster, ferris wheel.
```

## Después del diseño

- Stitch entrega HTML e imágenes: las pantallas se rehacen en React Native con los tokens de `apps/mobile/src/theme/tokens.ts`.
- Los 50 comodines (`apps/mobile/src/components/shared/joker-drawings.ts`) y los reversos se redibujan en pixel art aparte.
- Orden sugerido: tokens y letras → partida → tienda → menú → mesa, con un PR por grupo.
