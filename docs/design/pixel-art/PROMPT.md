# Rediseño en pixel art con Stitch

Encargo para diseñar en Stitch **todas** las pantallas de la app, los reversos y las cartas especiales. Decisión del usuario (2026-12-23): pixel art cercano al ambiente de Balatro, con todo el contenido original.

Versión 2 (2026-12-23). Cambios frente a la 1: paleta cerrada de 16 colores, textos y números reales en cada pantalla, 35 pantallas en vez de 19, láminas de cartas especiales y reglas para comprobar el resultado. El usuario pidió hacer todas las pantallas seguidas: solo se para para elegir el estilo.

**Hecho el 2026-12-23** con el estilo C, «Hojalata y lotería». Resultado y decisiones: [DESIGN.md](DESIGN.md).

## Preparar el equipo

1. `git clone https://github.com/Ezy01v1/Ezybalatro.git`, o `git fetch` si ya está clonado.
2. `git switch design/pixel-art` (esta rama).
3. Stitch: con el conector, o en https://stitch.google.com con la sesión iniciada. Los dos sirven.
4. Para ejecutar la app: Node 24 y pnpm 10, `pnpm install` y `pnpm dev:mobile`. Para diseñar no hace falta.

Las claves no están en el repo. El servidor local funciona sin ellas con `DEV_IDENTITY=true`; en Windows (PowerShell): `$env:DEV_IDENTITY='true'; pnpm dev:server`.

## Prompt para Claude

```text
Diseña en Stitch todas las pantallas de esta app, en un solo proyecto. Lee antes
CLAUDE.md, apps/mobile/src/i18n/es.ts (textos reales), apps/mobile/src/app,
apps/mobile/src/components y packages/engine/src/roguelike/content.ts (precios y
rarezas). No cambies código de la app.

1. Crea 3 propuestas de estilo SOLO de la pantalla 01 y espera a que yo elija.
2. Con la elegida, crea la lámina "00 Sistema": colores, letras, botones y sus
   estados, paneles, hojas, etiquetas y cartas.
3. Crea las pantallas 01 a 35 de la lista, sin parar entre grupos. Pega siempre
   el BLOQUE COMÚN delante. Una pantalla de Stitch por cada número, con ese nombre.
4. Crea las láminas de cartas: C1 a C6.
5. Revisa cada resultado con la LISTA DE COMPROBACIÓN y corrige lo que falle.
6. En la rama design/pixel-art guarda en docs/design/pixel-art/ las capturas PNG,
   el HTML y un DESIGN.md con colores (hex), letras y su licencia, tamaños y
   espacios. Haz commit y sube la rama.
```

## BLOQUE COMÚN (va delante de cada petición a Stitch)

```text
Mobile card game, portrait, 360x800, one-handed use. ORIGINAL pixel art: chunky
2px dark outlines, hard stepped corners (no border radius, no blur, no soft
gradients), 2-tone dithering for shade, 4px hard drop shadow. Mood: retro arcade
at a Latin American night fair: string lights, papel picado, ferris wheel,
striped awnings, tin toys, marigolds. Subtle scanlines, never over text. Do not
copy the art, fonts, jokers, logo or layout of any existing game.

ONLY these 16 colors:
outline #0A0710, night #140F1F, plum #2A1638, plum-high #45235A,
teal-deep #0F3B41, teal #1F7A78, chips-turquoise #45D0B5, gold #F2B63C,
gold-dark #A8691F, cream #FFF1CF, paper #E9CFA0, mult-red #E5414F,
orange #F47B3A, blue #3E8FE0, green #5DBB4B, lilac-gray #A997C0.

Meaning of color: turquoise = chips, red = mult, gold = money and the ONE main
button per screen, lilac-gray = secondary text. Never color alone: always add an
icon, word or shape. Suits: spades #0A0710, hearts #E5414F, diamonds #3E8FE0,
clubs #5DBB4B, on cream card faces.

UI text in Latin American Spanish, EXACTLY as written, with ñ, accents, ¿ and ¡.
Do not invent text, stats, currencies, tabs, nav bars or buttons. Touch targets
48px or more, 8px apart, main action at the bottom. Body text 16px or more,
captions 13px or more, contrast 4.5:1 or more. No emoji: pixel icons.
```

## Las 35 pantallas

Los textos entre comillas son literales.

### Partida

| N.º | Pantalla              | Contenido                                                                                                                                                                                                                                                                                                                                      |
| --- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Ciega normal          | "Nivel 1 · Ciega chica" · "$4" · "?" · "56 de 250" con barra · 5 espacios de comodín: Brasa "+4 mult", Alcancía "+$3" y 3 vacíos · "Color" "nv 1" 40 × 4 · "Valor / Palo" · 2 consumibles (Dorado y vacío) · "Mazo 42" · abanico de 8 cartas: A♠ K♠ Q♦ 10♠ 9♥ 7♠ 5♠ 4♣, con las 5 picas elegidas y levantadas · "Descartar 3" · "Jugar mano 3" |
| 02  | Jefe                  | "Nivel 3 · La Niebla" · etiqueta "Las ♠ no puntúan" · "0 de 3.960" · picas apagadas con una cruz · niebla de píxeles en el fondo · 4 comodines                                                                                                                                                                                                 |
| 03  | Conteo de puntos      | A♠ K♠ 10♠ 7♠ 5♠ ya contadas en el centro, comodín Brasa saltando con "+4 mult", "Color" 83 × 8, "Toca para saltar"                                                                                                                                                                                                                             |
| 04  | Elegir o saltar ciega | "Nivel 2" · "$11" · 3 filas: "Ciega chica" "Pasada"; "Ciega grande" "Ahora" "1.050" "+$4" "Si la saltas: Adelanto. +$10 al momento."; "El Reloj" "Después" "1.350" "+$5" "Una mano menos, un descarte más" · "Saltar te deja sin la recompensa y sin la tienda de esta ciega." · "Saltar ciega" · "Jugar ciega"                                |
| 05  | Ciega superada        | Hoja sobre la partida: "Recompensa de la ciega" $3, "Manos sobrantes (2)" $2, "Interés por ahorro" $1, "Comodines" $3, "Total" $9 · "Ir a la tienda"                                                                                                                                                                                           |
| 06  | Victoria              | "¡Run ganada!" · fuegos artificiales y noria encendida · "Llegaste al nivel 8" · "Mejor mano" "Póker 48.200" · "Semilla" "LUNA-42" · "Copiar semilla" · "Nueva run" · "Repetir semilla" · "Inicio"                                                                                                                                             |
| 07  | Derrota               | "Fin de la run" · feria apagada bajo la lluvia · "Llegaste al nivel 5" y los mismos datos y botones                                                                                                                                                                                                                                            |
| 08  | Niveles de mano       | Hoja con las 9 manos, su nivel y fichas × mult · "Cerrar" · "Abandonar run"                                                                                                                                                                                                                                                                    |
| 09  | Elegir cartas         | "Dorado" · "Elige hasta 2 cartas" · 1 elegida · "Cancelar" · "Aplicar"                                                                                                                                                                                                                                                                         |

### Tienda

| N.º | Pantalla            | Contenido                                                                                                                                                                                                                    |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10  | Ofertas             | "Tienda" · "$9" · "Tus comodines" · "Tus consumibles" · "Ver mazo · 52" · Prisma ("Poco común", "×1,5 mult.", "Comprar $6") · Pareja Feliz ("Comprar $4") · "Siguiente ciega" fijo abajo                                     |
| 11  | Ofertas, parte baja | Consumibles "Estudio: Color" $3 y "Tinta de Picas" $3 · "Renovar $3" "Solo cambia comodines y consumibles" · "Sobre de comodines" $6 · "Sobre de cartas" $5 · "Vale · mejora permanente" "Palco ampliado" $10 "Te faltan $1" |
| 12  | Sobre de comodines  | Sobre rasgado y brillo · "Elige 1" · 3 comodines con nombre y efecto: Banquero, Abanico, Edad de Oro (Legendario) · "Saltar sobre"                                                                                           |
| 13  | Sobre de cartas     | "Elige 1" · "Las cartas que elijas se añaden a tu mazo." · "Rey de corazones" Dorada, "Siete de tréboles" Volátil, "As de picas" Cargada · "Saltar sobre"                                                                    |
| 14  | Ficha de comodín    | Carta grande de Prisma Mayor, "Rareza: Raro", "Edición Lámina: +50 fichas cada mano.", "×1,75 mult." · "Vender $6" · "Cerrar"                                                                                                |
| 15  | Consumible          | "Estudio: Color" "Sube un nivel la mano Color: más fichas y más mult." · "Usar" · "Vender $1" · "Cerrar"                                                                                                                     |
| 16  | Tu mazo             | "Tu mazo" "52 cartas" "40 por robar" · 4 filas por palo · 3 cartas con mejora · leyenda                                                                                                                                      |

### Menú

| N.º | Pantalla            | Contenido                                                                                                                                                                                                                               |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17  | Inicio, primera vez | Título "NAIPES" como letrero de feria · "Roguelike" "Un jugador · sin conexión" "Nueva run" "Jugar con semilla" · "Mesa" "Hold'em en vivo · fichas virtuales" "Te damos 10.000 fichas al entrar" "Mesa rápida" · "Progreso" y engranaje |
| 18  | Inicio con run      | "10.000" fichas · "Run en curso · Nivel 3" · "Continuar run" principal · "Nueva run" secundario                                                                                                                                         |
| 19  | Semilla             | "Jugar con semilla" · campo "LUNA-42" · "La misma semilla reparte siempre las mismas cartas." · "Empezar" · "Volver"                                                                                                                    |
| 20  | Tutorial            | Partida con foco sobre dos ochos · "Paso 2 de 12" · "Tienes dos ochos: eso es un par. Tócalos para elegirlos." · "Saltar tutorial"                                                                                                      |
| 21  | Ayuda               | "Cómo se juega" · "Objetivo" · "En cada ciega" · "Las manos" con ejemplos de cartas · "Volver"                                                                                                                                          |
| 22  | Ajustes             | "Sonido" y "Vibración" con interruptor y texto de ayuda · "Cómo se juega" · "Repetir tutorial" · "Perfil y cuenta" · "Volver"                                                                                                           |
| 23  | Perfil              | "Apodo" "Colibri_7" "Guardar apodo" · "Fichas" "10.000" · "Cuenta de invitado" con su aviso · "Borrar mi cuenta"                                                                                                                        |
| 24  | Borrar cuenta       | "Borrar cuenta" con el aviso completo · "Sí, borrar mi cuenta" en rojo · "Cancelar"                                                                                                                                                     |
| 25  | Estadísticas        | "Progreso" · pestañas · "Runs jugadas" 24 · "Runs ganadas" 6 "25 %" · "Racha de victorias" 2 "Mejor: 3" · "Nivel más alto" 8 "de 8" · "Mejor mano" · "Mano favorita" "Color"                                                            |
| 26  | Colección           | "Comodines 18/50" en cuadrícula, con siluetas y ★ · "Jefes vencidos 5/13"                                                                                                                                                               |

### Mesa

| N.º | Pantalla        | Contenido                                                                                                                                                               |
| --- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 27  | Buscando mesa   | "Buscando mesa…" · "El servidor está despertando. Puede tardar hasta un minuto." · "Cancelar"                                                                           |
| 28  | Tu turno        | Óvalo con 5 rivales (Sol, Rita, Beto, Nico, Lupe) · "Ciegas 10/20" · "Bote 320" · flop J♠ 9♠ 4♥ y 2 reversos · tus K♠ Q♠ · "1.480" · "Retirarse" · "Pagar 40" · "Subir" |
| 29  | Apostar         | Selector: "120" grande · "Mín" "½ bote" "Bote" "Todo" · barra con − y + · "Cancelar" · "Subir a 120"                                                                    |
| 30  | Esperando       | "Esperando a Sol…" · Beto retirado, Nico "TODO", Lupe "Fuera"                                                                                                           |
| 31  | Final de mano   | "Sol gana 640" · "Escalera" · mesa J♠ 9♠ 4♥ 8♦ 2♣ y Sol con 10♥ 7♣ · 5 cartas ganadoras resaltadas y el resto atenuado · fichas volando                                 |
| 32  | Reconexión      | Banda "Reconectando…" · mesa atenuada y acciones bloqueadas                                                                                                             |
| 33  | Sin conexión    | Hoja "No pudimos conectar con la mesa. Revisa tu conexión." · "Reintentar" · "Volver al menú"                                                                           |
| 34  | Menú de la mesa | "Sentarme fuera" · "Salir de la mesa" · "Si sales ahora, te retiras de esta mano. ¿Salir?"                                                                              |
| 35  | Mesa cerrada    | "La mesa se cerró. Tus fichas volvieron a tu saldo." · "Buscar otra mesa" · "Volver al menú"                                                                            |

## Láminas de cartas

- **C1 y C2, reversos.** Rejilla de 64x90 píxeles, proporción 5:7, 4 colores cada uno, borde fino, sin texto. **Idénticos al girarlos 180 grados**: si no lo son, se sabe cómo está puesta la carta. Motivos: colibrí, jaguar, luna y sol, cempasúchil, gallo, noria; y además alebrije, lotería de estrellas, guacamayas, papel picado, trompo y serpiente emplumada.
- **C3, mejoras de carta (7).** Reforzada (placas de lata remachadas), Ancla (ancla y cadena), Cargada (rayos), Dorada (pan de oro), Pesada (piedra tallada), Volátil (llamas en las esquinas), Moneda (moneda girando). Cada una con marco propio que se reconoce sin color y a 60x84 px; el valor y el palo siempre legibles.
- **C4, ediciones de comodín (4).** Lámina (brillo metálico diagonal), Aura (halo de anillos), Iridiscente (franjas de cuatro colores), Amplio (marco que se abre hacia los lados). Sobre el mismo comodín, para compararlas.
- **C5, comodines legendarios (3) y rarezas.** Repartidor Estelar, Edad de Oro y Última Función, a carta completa, con marco exclusivo. Debajo, los marcos de Común, Poco común, Raro y Legendario.
- **C6, consumibles, sobres y vales.** Estudio, Mejora, Tinta, Ascenso, Chatarra y Gemelo; los 3 sobres; el vale como boleto de feria; los 2 jefes finales, El Soberano y El Avaro.

## LISTA DE COMPROBACIÓN

- Textos iguales a los de la lista, con ñ, tildes, ¿ y ¡. Nada inventado.
- Un solo botón dorado por pantalla. Botones de 48 px o más.
- Cartas: 8 en el abanico y todas con valor y palo visibles; ninguna repetida.
- Solo los 16 colores, sin esquinas redondas, degradados suaves ni emoji.
- Reversos iguales al girarlos 180 grados.
- Nada que recuerde a un arte, logotipo o comodín existente.

## Después del diseño

- Stitch entrega HTML e imágenes: las pantallas se rehacen en React Native con los tokens de `apps/mobile/src/theme/tokens.ts`.
- Los 50 comodines (`apps/mobile/src/components/shared/joker-drawings.ts`) y los reversos se redibujan en pixel art aparte.
- Orden sugerido: tokens y letras → partida → tienda → menú → mesa, con un PR por grupo.
