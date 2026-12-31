# EzyAb2 hacia 90 comodines

El primer hito es probar los ocho comodines que ya están en el código y llevar cinco más al Galaxy A56. Después se añaden los otros 25 por tandas, con una ilustración original por comodín.

| Catálogo | Comunes | Poco comunes | Raros | Legendarios | Total |
|---|---:|---:|---:|---:|---:|
| Actual | 24 | 22 | 10 | 4 | 60 |
| Primer hito | 25 | 24 | 11 | 5 | 65 |
| Meta | 35 | 35 | 15 | 5 | 90 |

## 1. Probar los ocho que ya existen

- Ejecutar las pruebas de la expansión, de la tienda y de las ilustraciones antes de editar el catálogo. Usar el commit de trabajo actual como punto de partida y conservar los cambios locales.
- Preparar semillas con un recorrido corto para encontrar y activar La Reserva, Caja Chica, Lacre Fresco, Contrapunto, Cambio Exacto, Puerta Trasera, Subasta Privada y Tiempo Prestado. Fijar las semillas de prueba cuando se cierre cada tanda, ya que ampliar el catálogo puede cambiar lo que ofrece una semilla.
- En el teléfono, revisar el dibujo en la tienda, la fila y la ficha. Comprobar los efectos que cambian el flujo de juego, especialmente el precio del primer sobre y la mano adicional de Tiempo Prestado. Cerrar y reabrir la app durante una partida para verificar la reanudación.

## 2. Añadir los primeros cinco

Registrar las definiciones en `packages/engine/src/roguelike/content.ts`. Reutilizar los efectos de puntuación y descarte existentes. Añadir el texto en `apps/mobile/src/i18n/es.ts` y un dibujo 16×16 propio por carta en `apps/mobile/src/components/shared/joker-drawings.ts`. Cada dibujo debe distinguirse por su silueta en el tamaño pequeño de la fila.

| Comodín | Rareza | Regla propuesta | Implementación |
|---|---|---|---|
| Patio de Recreo | Común | +8 fichas por cada carta del 2 al 5 que puntúe. | Usar `onCardScored`. Si Eco hace que la carta vuelva a puntuar, la bonificación se repite. |
| Mesa Mixta | Poco común | +15 mult si las cartas que puntúan cubren los cuatro palos. | Usar `onHandScored` con los palos de las cartas que aportaron al resultado. Probar una mano donde se juegan cuatro palos y solo puntúan tres. |
| Recibo Sellado | Poco común | +$2 la primera vez por ciega que descartas al menos una carta con sello. | Usar `onDiscard` y guardar por instancia en qué ciega se pagó. Probar dos sellos en un descarte, una segunda activación en la misma ciega y guardar antes del siguiente descarte. |
| Liquidación | Raro | Vender otro comodín mientras lo tienes activa ×2,5 mult en la primera mano de la siguiente ciega jugada. | Registrar la venta en el motor y aplicar la carga con `onHandScored`. Las ventas adicionales no acumulan cargas. La carga sobrevive a los saltos y se consume en la primera mano. |
| Imprenta Clandestina | Legendario | Al vencer a un jefe, puedes copiar una carta que puntuó en la mano ganadora y sigue en el mazo. La copia conserva el sello y la mejora. | Guardar la elección pendiente en la partida. Añadir una acción para elegir u omitir en el resumen del jefe y reutilizar la operación de duplicado con un ID nuevo. Resolver la elección antes de pasar a la tienda, al resultado final o a Infinito. |

## 3. Guardar los desbloqueos y mostrarlos en Colección

- Usar `apps/mobile/src/progress/` para almacenar los desbloqueos permanentes. Migrar las colecciones existentes y conservar sus descubrimientos, victorias y los 60 comodines disponibles. En `apps/mobile/src/app/progress.tsx`, mostrar el requisito de los bloqueados e indicar si los disponibles ya se descubrieron. Conservar la estrella de victoria.
- Evaluar requisitos a partir de acciones aceptadas por el motor. Recibo Sellado se abre al ganar una ciega en la que descartaste una carta con sello. Liquidación se abre al ganar en la primera mano de la siguiente ciega jugada después de vender un comodín. Imprenta Clandestina se abre al vencer a un jefe con una mano secreta. El desbloqueo aplica desde la próxima partida.
- Guardar los IDs elegibles al crear la partida. Usar el mismo filtro para tienda, sobres y fuentes de recompensa que generen comodines. El filtro también debe respetar condiciones de aparición dentro de la partida cuando una carta las tenga. Comprobar que guardar antes de una elección o recargar después de ganar una ciega conserva el resultado sin duplicarlo.
- Mantener catálogos compartidos y versionados para la diaria y las partidas con semilla, independientes del perfil. La partida normal y su continuación en Infinito usan el catálogo del perfil al inicio. Guardar la versión o la lista de IDs con la partida para que una actualización no altere futuras ofertas de una partida en curso. Probar la lectura de guardados existentes con `upgradeRun` para los campos nuevos.

## 4. Darle al quinto legendario una vía especial

- Añadir el **Pase de Medianoche** como recompensa de tienda. Se ofrece una vez por partida si saltas una ciega y ganas la siguiente que juegues en la primera mano. El requisito funciona aunque no tengas Puerta Trasera.
- Reutilizar el selector de sobres para elegir entre dos legendarios elegibles distintos, o uno si solo queda uno. Mostrar la recompensa al haber al menos un candidato. Comprobar un hueco libre al canjear y permitir liberar espacio antes de elegir. Guardar las opciones generadas para que reabrir la app no las cambie.
- Para la primera versión, los cuatro legendarios actuales conservan su aparición habitual. Imprenta Clandestina entra en el Pase al cumplir su desbloqueo. En diaria y semilla se incluye según el catálogo compartido. El Pase es la primera implementación de una vía especial inspirada en El Alma. Una familia completa de consumibles especiales requiere su propio diseño.

## 5. Completar los 90 por tandas

Después del primer hito faltan 10 comunes, 11 poco comunes y 4 raros. Distribuirlos en tandas de 10, 10 y 5, con unos siete desbloqueos adicionales. Priorizar efectos que apoyen los sellos y descartes, las cartas mejoradas, los saltos y etiquetas, las tiendas y ventas, la manipulación del mazo y las manos secretas.

Por cada tanda, comparar con el catálogo anterior usando las mismas semillas, mazos y dificultades con `pnpm sim:balance`. Revisar progreso por ante, victorias y qué estrategias llegan al final. Mantener los pesos de rareza iniciales mientras se mide el efecto de ampliar cada grupo. Ejecutar `pnpm test:engine`, `pnpm test:mobile`, `pnpm --filter @naipes/mobile lint` y `pnpm --filter @naipes/mobile typecheck`. Probar en el Galaxy A56 antes de empezar la siguiente tanda.

## 6. Probar por depuración inalámbrica en el Galaxy A56

1. Conectar la Mac y el Galaxy a la misma Wi-Fi. En el Galaxy, abrir **Opciones de desarrollador → Depuración inalámbrica → Vincular dispositivo con código**.
2. En la Mac, ejecutar `adb pair IP:PUERTO_VINCULACION` e introducir el código cuando ADB lo pida. Comprobar la conexión con `adb devices -l`. Si el dispositivo no aparece, ejecutar `adb connect IP:PUERTO_DEPURACION` con el puerto de la pantalla principal de depuración inalámbrica. [Documentación de Android](https://developer.android.com/tools/adb#connect-to-a-device-over-wi-fi)
3. Ejecutar `pnpm dev:mobile` desde la raíz y abrir el QR en Expo Go compatible con el SDK del proyecto. Expo sirve el código de la app desde la Mac. Si el Galaxy no alcanza Metro por la red, repetir con `pnpm --filter @naipes/mobile exec expo start --localhost`, ejecutar `adb reverse tcp:8081 tcp:8081` y abrir `exp://127.0.0.1:8081` en Expo Go. Si hay varios dispositivos, seleccionar el Galaxy con `adb -s IP:PUERTO_DEPURACION`. [Documentación de Expo](https://docs.expo.dev/get-started/start-developing/) · [Flujo local del repositorio](../../../CLAUDE.md#comandos)
4. En el primer pase físico, verificar la colección bloqueada y disponible, compra en tienda y sobre, la elección del Pase, la copia de una carta tras un jefe y la reanudación de cada elección. Repetir una semilla y una diaria con perfiles de distinto progreso para comprobar las mismas ofertas con el mismo recorrido. Si hace falta un APK independiente, el repositorio ya tiene un perfil interno `preview` que genera APK.
