# Diseño pixel art: Hojalata y lotería

Resultado del encargo de [PROMPT.md](PROMPT.md). El usuario eligió el estilo C, «Hojalata y lotería», el 2026-12-23. Es la referencia visual para rehacer las pantallas. Implementado: partida (`01` a `09`), tienda (`10` a `16`), menú (`17` a `26`), mesa (`27` a `35`), y los 50 comodines y 13 jefes.

- Proyecto de Stitch: https://stitch.google.com/projects/6619034544671075206
- `png/`: 42 imágenes a 2x (las pantallas miden 360x800; las láminas son más altas).
- `reversos/`: el Jaguar en SVG, en tres tamaños.
- `html/`: el código que exportó Stitch. Solo se cambió el reverso en `28`, `30`, `32`, `33` y `34`. Carga Tailwind y las letras desde internet: sirve de referencia, no para copiarlo en la app.

| Archivos     | Contenido                                                                            |
| ------------ | ------------------------------------------------------------------------------------ |
| `00_sistema` | Colores, letras, botones, paneles, estados de carta                                  |
| `01` a `09`  | Partida                                                                              |
| `10` a `16`  | Tienda, sobres, fichas y mazo                                                        |
| `17` a `26`  | Menú, tutorial, ajustes, perfil y progreso                                           |
| `27` a `35`  | Mesa                                                                                 |
| `c1`, `c2`   | 12 reversos                                                                          |
| `c3` a `c6`  | Mejoras, ediciones, legendarios y rarezas, consumibles, sobres, vale y jefes finales |

## Colores

| Nombre     | Hex       | Uso                                           |
| ---------- | --------- | --------------------------------------------- |
| outline    | `#0A0710` | Contornos, sombras, texto sobre fondos claros |
| night      | `#140F1F` | Paneles oscuros                               |
| plum       | `#2A1638` | Fondo del menú                                |
| plum-high  | `#45235A` | Botón secundario                              |
| teal-deep  | `#0F3B41` | Fondo de la mesa, ranuras vacías              |
| teal       | `#1F7A78` | Placas de hojalata, fieltro                   |
| turquoise  | `#45D0B5` | Fichas, selección, botones de comprar y pagar |
| gold       | `#F2B63C` | Dinero y el único botón principal             |
| gold-dark  | `#A8691F` | Borde del papel y de la mesa                  |
| cream      | `#FFF1CF` | Texto claro, cara de las cartas               |
| paper      | `#E9CFA0` | Paneles de papel, cartas atenuadas            |
| red        | `#E5414F` | Mult, peligro, corazones                      |
| orange     | `#F47B3A` | Avisos, rareza legendaria                     |
| blue       | `#3E8FE0` | Diamantes                                     |
| green      | `#5DBB4B` | Tréboles                                      |
| lilac-gray | `#A997C0` | Texto secundario                              |

Palos: picas outline, corazones red, diamantes blue, tréboles green.

Contraste medido: crema sobre teal 4,6 (el más justo junto a lila sobre teal-deep, 4,6); rojo sobre outline 4,9; el resto de las parejas principales, 7 o más.

## Letras

| Uso                               | Letra     | Tamaños (alto de línea)            |
| --------------------------------- | --------- | ---------------------------------- |
| Títulos, números, botones, cartas | Jersey 15 | 32 (34), 24 (26), 20 (22)          |
| Texto y etiquetas                 | VT323     | 20 (22), 18 (20), 16 (18), 15 (16) |

Las dos son de Google Fonts con licencia SIL Open Font License 1.1: se pueden incluir en la app si se conserva el archivo de licencia.

- Se descartó Pixelify Sans: su C parece O y su 5 parece S («Color» se leía «Oolor»).
- Cubren ñ, tildes, ¿ y ¡. **No traen ½ (Jersey 15), ★, ↻ ni los palos:** van como icono pixel. En `29_apostar` el ½ sale con otra letra; al implementarlo, dibujarlo.
- Sin mayúsculas forzadas.

## Formas y espacios

- Espacios: 4, 8, 12, 16 y 24 px.
- Contorno de 2 px, sombra dura de 4 px, sin esquinas redondas, desenfoques ni degradados suaves.
- Botón: 48 px de alto o más. Pulsado: baja y pierde sombra, 80 ms en 2 pasos.
- Un solo botón dorado por pantalla. Si la acción es destructiva o basta con tocar una carta, ninguno.
- Placa de hojalata (teal con remaches): información del juego. Papel (crema): textos y hojas.

## Reversos

SVG de 64x90 con rejilla entera. La mitad superior se dibuja una vez y se repite girada 180 grados.

- C1: Colibrí, Jaguar, Luna y sol, Cempasúchil, Gallo, Noria.
- C2: Alebrije, Estrellas, Guacamayas, Papel picado, Trompo, Serpiente.

**Reverso por defecto: Jaguar** (elegido por el usuario el 2026-12-23). El dibujo completo se emborrona al encogerlo, así que hay una versión para cada tamaño:

| Archivo                    | Rejilla | Uso                                              |
| -------------------------- | ------- | ------------------------------------------------ |
| `reversos/jaguar.svg`      | 64x90   | Carta grande                                     |
| `reversos/jaguar-mesa.svg` | 20x30   | Cartas de la mesa: 40x60 px más 2 px de contorno |
| `reversos/jaguar-mini.svg` | 10x14   | Cartas de los rivales, 10x14 px                  |

Mostrarlas solo a múltiplos enteros de su rejilla. Los otros 11 quedan disponibles.

**Un reverso por mazo del roguelike** (aprobado por el usuario el 2026-12-24), redibujados en 20x30 en `apps/mobile/src/components/shared/card-back.ts`: Clásico, Jaguar; Baraja Corta, Colibrí; Alcancía, Cempasúchil; Caja de Herramientas, Noria; Gran Elenco, Guacamaya. Se ven en «Más modos» y en «Jugar con semilla».

## Comprobado

- Los 12 reversos, girados 180 grados: 0 píxeles distintos.
- Solo los 16 colores en los 42 archivos (más transparencias de outline, night y lilac-gray para velos y niebla).
- Ningún botón por debajo de 48x48 px, ningún texto cortado por los lados y un botón dorado como máximo (la lámina 00 enseña dos estados).

## Pendiente al implementar

- Los reversos detallados usan de 5 a 7 colores, no los 4 del encargo.
- Nada se ha probado en un teléfono.

## Decisiones al implementar

- **Prisma y Prisma Mayor** se dibujan como un cristal: el rayo que se abre en arcoíris se parecía a la portada de un disco conocido.
- **Trébol** con tres lóbulos, para no confundirlo con la pica sin mirar el color.
- **Rarezas** con los colores de `c5`: crema, verde, rojo y dorado.
- **Mesa:** hay que conservar las apuestas de cada jugador, que faltan en `28` y `30`.
- El abanico no gira las cartas, solo las sube y baja. Durante el conteo se quita la fila de herramientas para que quepan las cartas jugadas.
- `06` y `07` muestran el puntaje de la mejor mano sin su nombre: la run no guarda qué mano fue.
- **Tienda:** los consumibles y los sobres llevan también su descripción, que el diseño omite: hay que poder leer qué hacen antes de comprar. Lo que no se puede comprar conserva su botón, apagado, con el motivo al lado.
- **Sobres** con los colores de `c6` (comodines ciruela, consumibles turquesa, cartas rojo), también en la tienda.
- **Dibujos compartidos:** los 9 estudios usan el mismo libro, las mejoras el mismo yunque y los 6 vales el mismo boleto. Las tintas cambian de color según el palo.
- **Cartas de sobre:** cara normal con su etiqueta, no las ilustraciones de `c3`.
- `16_tu_mazo`: etiquetas a 15 px y nombre del palo con su cantidad. Las cartas que ya salieron llevan borde punteado, con su nota en la leyenda.
- Confirmar una venta dice «¿Vender $6?»: el texto anterior no cabía en medio botón.
- **Inicio:** el saldo se muestra siempre, también la primera vez. El nombre va «EzyAb2» (antes «Naipes»), sin mayúsculas forzadas.
- **Tutorial:** conserva el puntaje, las fichas × mult y los botones, que el diseño `20` atenúa u omite: los textos hablan de ellos.
- **Progreso:** la mejor mano no lleva cartas dibujadas, porque no se guarda cuáles fueron. Los jefes vencidos siguen mostrando su regla; sus dibujos llegan en el paso 5.
- **Perfil:** el colibrí es un adorno fijo; todavía no se puede elegir avatar.
- **Mesa:** cada apuesta va junto a su jugador y el saldo sigue arriba. Al elegir el monto tus cartas quedan a la vista: en pantallas bajas se recorta la mesa. El ganador se anuncia en el centro, donde estaba el bote, para que la mesa no se mueva.
- **Salir de la mesa** pide la confirmación en su propio aviso, no dentro del menú.
- **Comodines y jefes** en rejilla de 16x16, más simples que las láminas `c5` y `c6`: así se leen también a 40 px en la fila de comodines.
