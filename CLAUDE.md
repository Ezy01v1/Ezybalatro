# EzyAb2 (nombre visible de la app desde el 2026-12-24; antes «Naipes»)

Contexto del proyecto para Claude Code y los agentes de `.claude/agents/`. Lo que dice este archivo manda sobre los defaults de los agentes. Si una sección dice "decidir en Fase 0", el ADR correspondiente la reemplaza cuando exista.

## Qué es

- App móvil (iOS + Android) de cartas con dos modos en la misma app:
  1. **Modo Roguelike** (un jugador, funciona offline): runs de póker donde juegas manos de 1 a 5 cartas para alcanzar un puntaje objetivo, con comodines que modifican la puntuación, tienda entre rondas y dificultad creciente. Inspirado en la mecánica de Balatro, con nombre, arte, textos, sonidos y set de comodines 100% originales.
  2. **Modo Mesa** (multijugador en tiempo real): Texas Hold'em No-Limit, 2 a 6 jugadores por mesa, con fichas virtuales sin valor monetario. Bots para llenar mesas y para desarrollar sin depender de otras personas.
- **Usuarios:** jugadores casuales de Latinoamérica (español primero) que juegan sesiones cortas en el teléfono, con una mano, a veces con datos móviles.
- **Flujo más frecuente:** abrir la app → continuar la run del roguelike, o "mesa rápida" para sentarse en una mesa con lugar.
- **Flujos raros pero de alto riesgo:** desconexión a mitad de mano con fichas en el bote; reparto con varios all-in (botes laterales); movimientos de fichas entre wallet y mesa; reinicio del servidor a mitad de mano.
- **Fuera de alcance (MVP):** dinero real, premios, compra de fichas, transferencia de fichas entre jugadores, torneos, chat libre, variantes distintas a Hold'em, versión web o escritorio.

## Stack y versiones

- Monorepo con workspaces (pnpm por defecto — decidir en Fase 0, ADR 0001):

```
apps/
  mobile/    Expo (React Native) + TypeScript strict + expo-router
  server/    NestJS + gateway Socket.IO + REST/OpenAPI
packages/
  engine/    reglas puras en TypeScript: cartas, RNG, evaluador de manos,
             máquina de estados de Hold'em, scoring del roguelike.
             SIN React, Nest, red, reloj ni Math.random.
  shared/    schemas Zod y tipos de mensajes cliente↔servidor y DTOs
docs/
  decisions/ ADRs
  protocol.md
```

- **Runtime:** Node.js LTS (fijado en `.nvmrc`) · TypeScript strict en todo el repo.
- **Móvil:** Expo + expo-router · animaciones con react-native-reanimated + react-native-gesture-handler · efectos visuales opcionales con @shopify/react-native-skia · expo-haptics · audio con la librería de audio vigente de Expo · tokens en expo-secure-store · guardado local de la run con expo-sqlite (o MMKV si se usa development build) · estilos de la UI (menús, lobby) con NativeWind o StyleSheet + tokens — decidir en Fase 0 verificando compatibilidad con el SDK de Expo.
- **Estado en el cliente:** Zustand para el estado del juego (envuelve al reducer del engine; la UI nunca calcula reglas) · TanStack Query para datos REST del servidor · socket.io-client para el Modo Mesa.
- **Backend:** NestJS · Socket.IO (`@nestjs/websockets`) · API REST + OpenAPI (Swagger).
- **Base de datos:** PostgreSQL en Supabase o Neon — decidir en Fase 0 (ADR 0005) · conexión pooled para la app, directa para migraciones.
- **ORM / migraciones:** Prisma o Drizzle — decidir en Fase 0.
- **Auth:** solo cuenta de invitado (anónima de Supabase) al primer arranque. Sin login con Google/Apple/email por ahora (decisión del 2026-11-24: Apple cobra por entrar al programa y no se necesita todavía); si algún día se agrega, se revisa el ADR 0005. Proveedor: Supabase (ADR 0005).
- **Jobs/colas:** ninguno en MVP (pg-boss si aparece la necesidad).
- **Redis:** ninguno en MVP. Una sola instancia del servidor con el estado de mesas en memoria (ver ADR 0004 y su disparador para escalar).
- **Hosting del servidor:** proceso persistente (WebSockets), NO serverless (ADR 0006) · Render plan gratis, región Ohio, definido en `render.yaml` (ADR 0009).
- **Tests:** Vitest + fast-check en `packages/engine` · runner por defecto de Nest en `apps/server` · jest-expo + React Native Testing Library en `apps/mobile` · Maestro para e2e móvil.
- **Builds y publicación:** EAS Build / EAS Submit / EAS Update.
- **Repo:** https://github.com/Ezy01v1/Ezybalatro.git · rama principal `main`.

## Comandos

Todos se corren desde la raíz. Requisitos: Node 24 (`.nvmrc`) y pnpm 10 (`packageManager` en `package.json`; si Corepack no tiene permisos, `npm i -g pnpm@10`).

- Instalar: `pnpm install`
- Dev móvil: `pnpm dev:mobile` (Expo; escanea el QR desde Expo Go). Por Wi‑Fi el Firewall de Windows bloquea el puerto 8081; lo que funciona es el cable USB: `adb reverse tcp:8081 tcp:8081` y luego `adb shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081 host.exp.exponent` (adb en `%LOCALAPPDATA%\Android\Sdk\platform-tools`). Dispositivo de prueba: Samsung Galaxy A56.
- Dev servidor: `pnpm dev:server` (copia `apps/server/.env.example` a `apps/server/.env`; variables de la 3c: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (pública, solo la usa el cliente de consola), `SUPABASE_SECRET_KEY` (secreta, solo servidor), `DEV_IDENTITY` (opt-in, `false` por defecto), `LOG_LEVEL`). Swagger de `/v1/me` en `http://localhost:<puerto>/docs`.
- Cliente de consola de la mesa (con el servidor corriendo): `pnpm play -- --guest` (invitado de Supabase; lee `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` de `apps/server/.env`) o `pnpm play -- --name <nombre>` (solo con `DEV_IDENTITY=true` en el servidor) (opciones `--url`, `--buy-in`; comandos `f k c b<n> r<n> a sitout sitin leave q`). Server y cliente en terminales distintas; `pnpm play` usa el `dist` que compila `pnpm dev:server` (no recompila: `nest build` borra `dist` y tumbaría al server). En PowerShell, otro puerto se fija con `$env:PORT = '3111'; pnpm dev:server` y `--url http://localhost:3111` (en este equipo el 3000 suele estar ocupado). Más adelante el teléfono llegará al servidor de la PC por USB con `adb reverse tcp:3000 tcp:3000`.
- Apuntar la app a un servidor local: `$env:EXPO_PUBLIC_SERVER_URL='http://localhost:3111'` antes de `pnpm dev:mobile` y `adb reverse tcp:3111 tcp:3111` (por defecto usa el servidor de Render).
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck` (compila antes `packages/*`)
- Tests: `pnpm test` (todo) · `pnpm test:engine` (cobertura: `pnpm --filter @naipes/engine test:coverage`) · `pnpm test:server` (unit + e2e) · `pnpm test:mobile` · e2e móvil con Maestro: `maestro test apps/mobile/.maestro/` (requiere el CLI de Maestro y el teléfono por USB con Expo Go)
- Build: `pnpm build` (packages + server) · bundle móvil: `pnpm export:mobile`
- APK instalable sin cable (EAS Build, nube de Expo, plan gratis): desde `apps/mobile`, `eas build -p android --profile preview` (requiere `npm i -g eas-cli` y `eas login`; apunta al servidor de Render; paquete `com.ezy01v1.naipes`).
- Deploy del servidor (Render, `render.yaml`): push a `main` → Render despliega cuando el CI de GitHub pasa (build: instalar, compilar y `prisma migrate deploy`). Secretos (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SECRET_KEY`) solo en el panel de Render; logs en el panel. Plan gratis: se duerme tras 15 min sin tráfico y despierta en ~1 min con la primera conexión. Al apagar drena las mesas hasta `SHUTDOWN_DRAIN_MS` (20 s en Render: el plan gratis da 30 s antes de `SIGKILL`).
- Icono de la app (jaguar en pixel art): se dibuja en `apps/mobile/scripts/generate-app-icon.mjs`; `node apps/mobile/scripts/generate-app-icon.mjs` regenera los PNG. El nombre y el icono instalados solo cambian con un APK nuevo. El paquete (`com.ezy01v1.naipes`), el `slug` y el `scheme` siguen siendo «naipes»: cambiarlos crearía otra app y perdería las partidas guardadas.
- Compilar solo los paquetes compartidos: `pnpm build:packages`
- Migraciones (Prisma): crear/aplicar en desarrollo `pnpm db:migrate:dev` · aplicar en Supabase/producción `pnpm db:migrate:deploy` (usa `DIRECT_URL`, session pooler 5432). Tests de integración con Postgres embebido: `pnpm --filter @naipes/server test:int`.
- Base de datos en desarrollo: con `DATABASE_URL` vacío (y `NODE_ENV` distinto de `production`) `pnpm dev:server` levanta un Postgres embebido en `apps/server/.local-db/` (ignorado por git). Para Supabase: `DATABASE_URL` = transaction pooler (6543), `DIRECT_URL` = session pooler (5432).
- Seed: no hace falta; la cuenta (10000 fichas) se crea al conectar.
- Simulación de balance del roguelike: `pnpm sim:balance` (opciones: `-- --runs 500 --json`, `--no-skip`, `--config '{"anteTargets":[...]}'`) · semilla para el e2e: `node packages/engine/scripts/find-e2e-seed.mjs`

Notas del esqueleto:

- `packages/engine` y `packages/shared` compilan a CommonJS en `dist/`. Metro (mobile) los consume desde `src/` por la condición `react-native` de `exports`; server y typecheck usan `dist/`. Por eso `typecheck`, `test` y `dev:server` corren `build:packages` primero.
- Nest 12 se publica solo como ESM; el server es CommonJS y lo carga con `require(esm)` de Node 24. Jest del server corre con `--experimental-vm-modules` (igual que la plantilla oficial de Nest 12).
- En `apps/mobile`, los tests van en `src/__tests__/` (nunca en `src/app/`: expo-router trataría cualquier archivo ahí como una ruta). RNTL 14: `await render(...)`.

## Convenciones del proyecto

- Código, nombres, commits y ramas en inglés. UI en español (es-419), con los textos centralizados en un solo lugar para poder traducir después.
- Conventional Commits · ramas cortas `feat/…`, `fix/…` · PR con squash merge · CI verde obligatorio.
- Formato de error REST: `{ "error": { "code": "…", "message": "…", "requestId": "…" } }`.
- Errores del socket: `{ "type": "error", "code": "NOT_YOUR_TURN" | "INVALID_AMOUNT" | "STALE_SEQ" | …, "message": "…" }`.
- Las reglas del juego viven SOLO en `packages/engine`. Si una regla aparece en un componente, un gateway o un service, es un bug.
- Contenido del roguelike (comodines, jefes, consumibles, tabla de objetivos) definido como datos en archivos de configuración, no como `if` repartidos por el código.

## Diseño

- No hay Figma: el agente `disenador-ui-ux` (modo DISEÑAR) produce contrato de diseño y tokens antes de implementar pantallas.
- Temática visual: **«Hojalata y lotería»**, pixel art (elegida el 2026-12-23): `docs/design/pixel-art/DESIGN.md` y sus capturas mandan sobre los diseños anteriores en lo visual. El usuario quiere un estilo pixel art cercano al de Balatro (decisión del 2026-12-23), con arte, tipografía y pantallas propios: ver "Propiedad intelectual".
- Orientación vertical, uso con una mano, 360 px de ancho como referencia mínima.
- Densidad: compacta en la mesa de juego; equilibrada en menús.
- Tema oscuro: el juego es de fondo oscuro por diseño; no hace falta toggle de tema.
- Animaciones con propósito (repartir, seleccionar, puntuar, activar comodín), sobre transform/opacity, 60 fps en Android de gama media, respetando "reducir movimiento" del sistema.

## Dominio

### Glosario — Modo Roguelike

- **Run:** partida completa desde el nivel 1 hasta ganar o perder.
- **Nivel (ante):** 8 niveles; cada uno tiene 3 ciegas: pequeña, grande y jefe.
- **Ciega:** ronda con un puntaje objetivo. El jugador tiene N manos y M descartes para alcanzarlo.
- **Mano jugada:** 1 a 5 cartas seleccionadas. Se detecta el tipo de mano y solo las cartas que la forman "puntúan".
- **Puntaje de una mano:** Fichas × Multiplicador. Cada tipo de mano tiene fichas y multiplicador base, y nivel mejorable.
- **Comodín** (nombre final pendiente): modificador pasivo. Espacios limitados (5 por defecto). El orden de izquierda a derecha importa.
- **Consumible:** carta de un solo uso (subir de nivel un tipo de mano, modificar cartas del mazo, etc.).
- **Jefe:** ciega con una regla que estorba (p. ej. un palo no puntúa).
- **Tienda:** entre ciegas; se paga con el dinero de la run (no son las fichas del Modo Mesa).
- **Semilla:** texto que determina toda la aleatoriedad de la run.

### Glosario — Modo Mesa

- **Fichas (wallet):** saldo virtual del usuario fuera de la mesa.
- **Stack:** fichas que el jugador tiene sentado en una mesa.
- **Buy-in / cash-out:** pasar fichas de wallet a mesa y de vuelta.
- **Mano (hand):** una repartición completa con ID propio.
- **Calle:** preflop, flop, turn, river.
- **Bote principal / botes laterales:** se crean cuando hay all-in de distintos tamaños.
- **Showdown:** comparación de manos al final.
- **Sentado fuera (sitting out):** en la mesa pero sin recibir cartas.

### Entidades y estados

- Run: `in_progress → won | lost | abandoned`
- Table: `open → running → closed`
- Seat: `empty → seated → sitting_out → leaving → empty`
- Hand: `waiting → preflop → flop → turn → river → showdown → settled` (atajo: si todos menos uno se retiran, pasa directo a `settled`). Desde cualquier calle puede pasar a `voided` si el servidor se reinicia a mitad de mano (ADR 0004): la mano se anula y los stacks vuelven a los del final de la mano anterior.
- Diagramas completos de estados y ERD: `docs/domain-model.md`.

### Invariantes críticas (nunca se pueden romper)

1. **Conservación de fichas:** durante una mano, suma(stacks) + suma(botes) es constante. Al liquidar no se crean ni se pierden fichas; la ficha impar de un empate va al primer ganador a la izquierda del botón. A nivel global: suma(wallets) + suma(stacks en mesas) solo cambia por movimientos registrados en el ledger (recarga diaria, recompensas).
2. Cada carta existe una sola vez por mazo / por mano.
3. El servidor es la única autoridad del Modo Mesa. El cliente envía intenciones; el servidor valida turno, monto mínimo de subida, stack disponible y número de secuencia.
4. Las cartas privadas de un jugador nunca llegan a otro cliente antes del showdown: ni en payloads, ni en logs, ni en estado de depuración, ni en mensajes de error.
5. **Aleatoriedad:** en el Modo Mesa, barajado Fisher-Yates con CSPRNG (`crypto`) en el servidor. En el roguelike, PRNG con semilla: misma semilla + mismas acciones = mismo resultado, siempre.
6. El engine es puro y determinista: recibe el RNG y el tiempo inyectados; no lee reloj, red ni `Math.random`.
7. Movimientos de fichas wallet ↔ mesa en transacción, con asiento en `chip_ledger` y `UPDATE` condicionado. Nunca leer → calcular en JS → escribir. Saldo nunca negativo (CHECK en BD).
8. Fichas como enteros (`bigint` en BD, enteros en el engine). El puntaje del roguelike puede crecer muchísimo y usar multiplicadores decimales: se representa como `number` con notación científica en la UI; si el juego tardío lo desborda, se migra a una librería de números grandes (decisión documentada en ADR).

## Restricciones

- **Sin dinero real:** fichas virtuales gratuitas (saldo inicial + recarga diaria), sin cash-out, sin premios, sin compra de fichas en el MVP, no transferibles entre jugadores. Monetización futura, si la hay, solo con cosméticos o anuncios, y con revisión previa de políticas.
- **Tiendas:** el Modo Mesa es simulación de apuestas → clasificación por edad alta en App Store y Google Play. Verificar los requisitos vigentes de ambas tiendas antes de publicar (cambian seguido). Apple exige poder borrar la cuenta desde la app.
- **Propiedad intelectual:** no usar el nombre "Balatro" (tampoco en la ficha de la tienda), ni su arte, tipografía, música, nombres o textos de comodines. Las mecánicas generales sirven de inspiración; todo el contenido es original.
- **Dispositivos:** Android de gama media con datos móviles es el objetivo principal; también iOS. El roguelike funciona completo sin red.
- Idioma es-419 · BD en UTC (`timestamptz`) · el "día" de la recarga diaria y del desafío diario se define en UTC salvo que un ADR diga otra cosa.
- Presupuesto mensual de infraestructura: $0 por ahora (solo planes gratuitos; plan pago de Render con la beta pública, ADR 0009).
- **Datos personales:** mínimos (nickname, avatar de un set predefinido, proveedor de login). Sin uploads de fotos en MVP.

## Decisiones tomadas

- ADRs en `docs/decisions/` (no se contradicen sin un ADR nuevo que los reemplace). Aceptados el 2026-10-03:
  - 0001 pnpm workspaces, sin Turborepo · Expo SDK 57
  - 0002 Expo + React Native (Reanimated; Skia solo para efectos)
  - 0003 Engine puro: `Rng` inyectado, tiempo como acción, `viewFor` redacta la vista de cada asiento
  - 0004 Socket.IO autoritativo, 1 instancia, mesas en memoria, persistencia al liquidar cada mano
  - 0005 Supabase (Postgres + Auth, solo vía backend) · ORM **Prisma**
  - 0006 PaaS con proceso persistente (proveedor a elegir en Fase 3)
  - 0007 StyleSheet + tokens tipados (sin NativeWind)
  - 0008 Reglas de Hold'em: dead button completo con ciegas perdidas, reapertura acumulada de all-ins incompletos (TDA), timeout = check o fold + sitting out, muck automático de perdedores
  - 0009 (2026-10-16) Render plan gratis mientras no haya presupuesto: sleep aceptado, drenado al apagar, candado de instancia (advisory lock) para los deploys sin corte
- Decisiones rápidas sin ADR todavía:
  - Una sola app con dos modos.
  - Hold'em No-Limit, 2–6 jugadores, mesas de cash con fichas virtuales.
  - Roguelike primero (sale antes, no depende del servidor); multijugador después.

## Estado actual

- **Hecho:** Fase 0. ADRs 0001–0007 aceptados, modelo de dominio (`docs/domain-model.md`), esqueleto del monorepo (mobile con pantalla de inicio, server con `/health` + gateway `ping`, engine con `Rng`/`shuffle`, shared con schemas de error), lint/typecheck/tests desde la raíz, CI en GitHub Actions.
- **Hecho:** Fase 1 (engine), en `main`: cartas, `SeededRng` (sfc32 + cyrb128, sub-streams por propósito), evaluador Hold'em (5 de 7) y del roguelike (1–5 cartas), reducer de Hold'em NL (`holdemReducer`, `legalActions`, `viewFor`, botes laterales), scoring del roguelike con comodines como datos + hooks, y reducer de la run con log reproducible (`createRun`/`runReducer`/`replayRun`). El mazo de cada mano de Hold'em entra barajado en la acción `postBlinds` (lo baraja el server con CSPRNG).
- **Hecho:** reglas de Hold'em validadas por el usuario (ADR 0008): dead button y muck de perdedores implementados.
- **Hecho:** Fase 2 (roguelike jugable), en `main`: diseño aprobado (dirección B "Gran Salón", `docs/design/fase2-roguelike-diseno.md`), contenido del MVP como datos en el engine (20 comodines, 5 jefes, estudios para subir de nivel, tienda con renovar de costo creciente y venta, economía), números ajustados con `pnpm sim:balance` (bot codicioso: ~8 % de victorias, mediana nivel 5), app móvil con Zustand sobre el reducer del engine, guardado con `expo-sqlite/kv-store`, semilla visible y jugar con semilla, animaciones Reanimated, gestos, háptica y sonidos originales CC0. Probado en el Galaxy A56 (2026-10-04, Expo Go, bundle de desarrollo, pantalla a 120 Hz): flujo completo semilla → jugar → ciega superada → tienda → comprar → arrastrar comodines → perder → fin de run con semilla, y "Continuar run" tras cerrar la app. Frames: p50 11 ms, p95 14–15 ms, p99 19–23 ms, ~4 % de frames tarde. Pendiente: correr el flujo de Maestro (`apps/mobile/.maestro/roguelike-first-blind.yaml`, validado a mano en el teléfono; Maestro requiere Java 17+) y medir con un build de producción.
- **Hecho:** Fase 3a, en `main`: mesa Hold'em en tiempo real sin BD (gateway Socket.IO con identidad de desarrollo y rate limit, mesas en memoria con cola de comandos, timers de turno/desconexión/sitting out, barajado CSPRNG, bots con heurística del engine, mesa rápida con relleno de bots, cliente de consola `pnpm play`). Protocolo en `docs/protocol.md`; spec y plan en `docs/superpowers/`. Probada a mano por el usuario (2026-10-07) contra bots.
- **Hecho:** Fase 3b, en `main`: persistencia y fichas con Prisma 7.10 sobre Supabase (proyecto original en East US, Ohio; reemplazado en la 3c): cuentas con 10.000 iniciales y recarga diaria hasta 2.000, `chip_ledger`, buy-in/cash-out y manos liquidadas en transacción, mesa "degradada" con reintentos si la base falla, recuperación de stacks al arrancar. Postgres embebido para tests y desarrollo local. Migraciones aplicadas en Supabase y probada a mano por el usuario (2026-10-08): jugar → apagar → fichas de vuelta en el wallet, conservación exacta.
- **Hecho:** Fase 3c, en `main`: auth real con Supabase (invitado anónimo, tokens validados por JWKS en el server), REST `/v1/me` (GET/PATCH/DELETE) con Swagger en `/docs`, logs estructurados (pino + requestId) y `helmet`, borrar cuenta anonimizándola y borrando el usuario de Supabase Auth (con reintento al arrancar). Proyecto de Supabase nuevo `kptoaakzlikfcxerckxe` (Canadá, ca-central-1; pooler `aws-1-ca-central-1.pooler.supabase.com`), migraciones aplicadas. Probada a mano por el usuario (2026-10-13): `pnpm play -- --guest` contra bots, `/docs`, `DELETE /v1/me` → 204 y usuario borrado en Supabase Auth.
- **Hecho:** Fase 3d, en `main`: servidor desplegado en Render (plan gratis, Ohio) en **https://naipes-server.onrender.com** desde `render.yaml` (deploy al hacer push a `main` con CI verde). Drenado de mesas al apagar (`SHUTDOWN_DRAIN_MS` 20 s), candado de instancia (advisory lock) y recuperación en segundo plano para los deploys sin corte, ADR 0009. Probada el 2026-10-20: `/health`, `/v1/me`, `DELETE /v1/me` y partida del usuario con `pnpm play -- --guest --url https://naipes-server.onrender.com`.
- **Hecho:** Fase 4b (diseño, sin código): mesa en óvalo clásico, selector de monto con rápidos (Mín, ½ bote, Bote, Todo) + slider, estados de conexión y menú principal con dos tarjetas. Aprobado el 2026-10-24: `docs/design/fase4-mesa-diseno.md` y wireframes en `docs/design/fase4/`.
- **Hecho (pendiente de prueba en dispositivo):** Fase 4a implementada en la rama `feat/phase-4a-table` (sesión de invitado, cliente de la mesa con Zustand, pantalla de mesa, animaciones/háptica/sonido, menú principal de dos tarjetas). Falta la prueba del usuario en el Galaxy A56: checklist en `docs/superpowers/specs/2026-10-27-fase4a-mesa-app-design.md` ("Prueba manual pendiente").
- **Hecho (pendiente de prueba en dispositivo):** Fase 4c implementada sobre la misma rama `feat/phase-4a-table` (2026-11-24): pantalla de perfil (apodo editable, saldo, aviso de invitado) y borrar cuenta desde el engranaje del menú; sin login con Google/Apple (descartado). Checklist en `docs/superpowers/specs/2026-11-24-fase4c-perfil-design.md`.
- **Hecho (pendiente de prueba en dispositivo):** Fase 5a (consumibles con inventario) en la rama `feat/phase-5a-consumables` (2026-11-26; apilada sobre `feat/phase-4a-table`, así que mergearla también trae la 4a y la 4c): 22 consumibles como datos (9 estudios, 6 mejoras de carta, 4 de palo, subir valor, destruir, duplicar), inventario de 2 espacios, las 6 mejoras de carta ya se pueden obtener, tienda con consumibles, modo elegir cartas, marca de mejoras en la carta y visor del mazo. Las runs guardadas con la versión 1 se descartan (el guardado pasa a versión 2). Diseño en `docs/superpowers/specs/2026-11-24-fase5-roguelike-profundidad-design.md`, plan en `docs/superpowers/plans/2026-11-24-fase5a-consumibles.md`, UI en `docs/design/fase5a-consumibles-diseno.md` (aprobado por el controlador por delegación, pendiente de revisión del usuario). Checklist en `docs/superpowers/specs/2026-11-26-fase5a-consumibles-prueba.md`. Simulador: 5,2 % de victorias (7,8 % antes; el bot solo usa estudios).
- **Hecho (pendiente de prueba en dispositivo):** Fase 5b (sobres y vales) en la rama `feat/phase-5b-packs-vouchers` (2026-11-27; apilada sobre `feat/phase-5a-consumables`, que sigue en el PR 1): la tienda ofrece 2 comodines, 2 consumibles, **2 sobres** y **1 vale** (3 sobres y 6 vales como datos en `content.ts`). Un sobre se abre al comprarlo (`openPack`; hoja que no se puede cerrar, solo elegir o saltar; sobrevive a cerrar la app) y un vale cambia la config de la run al comprarlo (+1 mano/descarte desde la siguiente ciega, +1 espacio de comodín/consumible, renovar −$1, interés máx. +$1). Renovar solo cambia comodines y consumibles. Azar nuevo en el sub-stream `rng.pack` (no mueve lo que ya sortea `rng.shop`). El guardado pasa a versión 3. Diseño en `docs/superpowers/specs/2026-11-27-fase5b-sobres-vales-design.md`, plan en `docs/superpowers/plans/2026-11-27-fase5b-sobres-vales.md`, UI en `docs/design/fase5b-sobres-vales-diseno.md` (aprobado por el controlador por delegación, pendiente de revisión del usuario). Checklist en `docs/superpowers/specs/2026-11-27-fase5b-sobres-vales-prueba.md`. Simulador (500 runs): 11,4 % de victorias con el bot que compra vales y el sobre de comodines (5,2 % antes); el bot compra ~5 vales por run, así que los vales parecen fuertes: se ajustan en la 5f.
- **Hecho (pendiente de prueba en dispositivo):** Fase 5c (efectos de puntaje) en la rama `feat/phase-5b-packs-vouchers` (2026-11-27; sigue apilada, aún sin rama propia): el puntaje gana azar reproducible (`ctx.roll(n, d)` sobre el sub-stream `rng.score`, que no mueve `shop` ni `pack`), repeticiones de cartas que puntúan (`retriggers` en comodines y mejoras, tope `MAX_RETRIGGERS = 3`) y **ediciones de comodín** (`foil` +50 fichas, `holo` +10 mult, `poly` ×1,5, `ample` +1 espacio; cada oferta de comodín trae una con probabilidad 1/`editionOneIn` = 1/8, con sobreprecio; los comodines de sobre no traen edición). Contenido nuevo como datos: 4 comodines de repetición, 3 de suerte y la mejora «Moneda» (27 comodines y 7 mejoras). El guardado pasa a versión 4. La app marca las pasadas repetidas con ↻ en el escenario de puntaje y muestra la edición en el riel, el detalle y la tienda. ADR 0010, diseño en `docs/superpowers/specs/2026-11-27-fase5c-efectos-puntaje-design.md`, plan en `docs/superpowers/plans/2026-11-27-fase5c-efectos-puntaje.md`, checklist en `docs/superpowers/specs/2026-11-27-fase5c-efectos-puntaje-prueba.md`. Simulador (300 runs, bot sin cambios de política): 7,3 % de victorias (sin ediciones de carta; los vales siguen fuertes: ajuste en la 5f). La semilla `E2E-9` de Maestro sigue valiendo (oferta 0 ahora es `last_encore`, $6).
- **Hecho (pendiente de prueba en dispositivo):** Fase 5d (más comodines y jefes) en la rama `feat/phase-5d-content` (2026-11-28, desde `main` con 4a–5c ya mergeadas): 50 comodines (22 comunes, 19 poco comunes, 6 raros, 3 legendarios) y 13 jefes (11 regulares y 2 finales para el nivel 8: El Soberano y El Avaro). Cinco extensiones pequeñas del motor: sorteo con pesos por rareza (`RunConfig.rarityWeights` 60/30/9/1, un solo legendario por sorteo; `drawJokers`), `HandContext` con `ante`, `blind`, `jokerCount`, `deckSize` y `handLevel`, hook `onBlindStart` (manos, descartes y cartas en mano extra para esa ciega, con mínimos 1/0/1), reglas de jefe `maxCardsPlayed`, `handCost` y `targetMultiplier` con `tier` y `pickBoss` por nivel (`maxCardsPlayable(state)` para la UI). El guardado pasa a versión 5. La app muestra la rareza con un rótulo de texto (ofertas no comunes y detalle) y limita la selección al tope del jefe. Diseño en `docs/superpowers/specs/2026-11-28-fase5d-comodines-jefes-design.md`, plan en `docs/superpowers/plans/2026-11-28-fase5d-comodines-jefes.md`, checklist en `docs/superpowers/specs/2026-11-28-fase5d-comodines-jefes-prueba.md`. Simulador (1000 runs): ~3 % de victorias (7,3 % en la 5c): bajó por los jefes finales (El Soberano pierde 23 de 35, El Avaro 15 de 32), «La Mordaza» (94 de 375) y un catálogo más grande; se rebalancea en la 5f. `E2E-9` sigue valiendo (oferta 0 ahora es `tip_jar`, $4). El sorteo de comodines elige primero la rareza (por pesos) y luego el comodín.
  - Deuda técnica de la 5d (revisión final, menores diferidos): `onBlindStart` no hace «saltar» al comodín en el riel (solo cambian los contadores); un delta negativo del jefe se come los bonos de los comodines de inicio de ciega (La Sequía anula «Respiro» y «Arca de Guerra»: el evento igual los reporta); `RunConfig.rarityWeights` no enteros revientan `nextInt` (documentar o validar); sin guarda de contenido para `maxCardsPlayed` ≤ 0 ni deltas fraccionarios; el cobro de «El Cobrador» no tiene aviso (`handScored.bossCost` sin leer en la app); un legendario puede salir en la tienda y otro en un sobre de la misma visita.
- **Hecho (pendiente de prueba en dispositivo):** Fases 5e, 5f y 4d en la rama `feat/phase-5e-5f-table-polish` (2026-12-23, desde `main`). **5e:** fase `blindSelect` tras la tienda (`startBlind`/`skipBlind`; la primera ciega de la run empieza directa; el jefe no se salta) y 9 etiquetas como datos (`TAGS`, azar en `rng.tag`); guardado versión 6. **5f:** el bot del simulador usa todas las herramientas; con él los números de la 5d daban 73 % de victorias, y tras subir `anteTargets`, repartir la dureza de los jefes finales y bajar «Descarte Sabio» y «Conjunto» queda en 25–29 % (meta 20–35 %). **4d:** `turn.totalMs` y `disconnected` en `table:update` (opcionales), 5 cartas ganadoras resaltadas, y la app adopta un update con el mismo `seq`. Además, 50 ilustraciones vectoriales originales (`joker-drawings.ts`) y los 12 sonidos rehechos. Diseño, decisiones y checklist en `docs/superpowers/specs/2026-12-23-fase5e-5f-4d-design.md`.
- **Hecho (pendiente de prueba en dispositivo):** Fase 6a (primera experiencia) en la rama `feat/onboarding-settings` (2026-12-23). **Tutorial** jugable de 12 pasos sobre el motor real (`src/tutorial/script.ts`: semilla `TUTORIAL-267` y config propias; un test lo repite y falla si el contenido lo rompe); vive en memoria y nunca toca la run guardada; se abre solo con la primera «Nueva run» y se puede saltar o repetir. **Ayuda** en `/help`, con botón «?» en la ciega, la tienda y la elección de ciega. **Ajustes** en `/settings` (engranaje del menú): sonido, vibración, ayuda, tutorial y perfil; se guardan en `app.settings` (`src/settings/settings.ts`).
- **Hecho (pendiente de prueba en dispositivo):** Fase 6b (estadísticas y colección) en la rama `feat/stats-collection` (2026-12-23). Pantalla `/progress` (botón «Progreso» del menú): runs, racha, nivel más alto, mejor mano y mano favorita; colección de comodines (se descubren al tenerlos; ★ si ganaste con él) y jefes vencidos. Lógica pura en `src/progress/progress.ts` (cuenta los eventos del engine al aceptar cada acción), guardada en `roguelike.progress`; al cargar, un campo ilegible vale cero y el resto se conserva. Solo vive en el teléfono; el tutorial no cuenta.
- **Hecho (pendiente de prueba en dispositivo):** Rediseño pixel art, paso 1 de 5 (partida), en `main` (2026-12-24). Tokens nuevos (`palette` de 16 colores, letras Jersey 15 y VT323), así que **toda** la app toma ya la paleta y las letras; con la composición del diseño están las pantallas 01 a 09. Piezas: `ui/Panel.tsx` (hojalata, papel, `Chip`), `ui/surface.ts` (`Text` cambia los acentos que no se leen sobre hojalata o papel), `shared/pixel-art.tsx` (dibujos como filas de letras). Los símbolos que faltan en las letras (palos, ★ ↻ ✓ ⚙ ½) salen de `NaipesIcons.ttf`: se dibujan en `src/theme/pixel-glyphs.json` y se genera con `node apps/mobile/scripts/generate-icon-font.mjs`; `Text` la usa solo. Nunca usar `fontWeight` (las letras tienen un solo peso).
- **Hecho (pendiente de prueba en dispositivo):** Rediseño pixel art, paso 2 de 5 (tienda y sobres), en `main` (2026-12-24, PR 11). Pantallas 10 a 16: tienda con toldo (`ui/Awning.tsx`) y ofertas de dos en dos (`OfferCard`, `VoucherTicket`), sobre abierto a pantalla completa, fichas de comodín y consumible con dibujo (`Sheet` con `art`), y mazo que marca con borde punteado las cartas que ya salieron en la ciega. Dibujos de consumibles, sobres y vale en `components/shared/item-drawings.ts` (rejilla 16×16).
- **Hecho (pendiente de prueba en dispositivo):** Rediseño pixel art, paso 3 de 5 (menú), en `main` (2026-12-24, PR 11). Pantallas 17 a 26: inicio con la noria, semilla, tutorial con el loro, ayuda, ajustes, perfil, borrar cuenta (ahora en una hoja aparte) y progreso. Dibujos en `components/shared/menu-drawings.ts`. En el tutorial, «Siguiente» ocupa el sitio de los botones de jugar y el consejo se oculta durante el conteo, para que quepa en pantallas de 640 px.
- **Hecho (pendiente de prueba en dispositivo):** Rediseño pixel art, pasos 4 (mesa) y 5 (comodines y jefes) en la rama `feat/pixel-art-table` (2026-12-24, desde `main`). Pantallas 27 a 35: mesa con esquinas escalonadas, placas con avatar de animal (uno por asiento), reverso del Jaguar, selector de monto, búsqueda, reconexión y mesa cerrada; dibujos en `components/table/table-drawings.ts`. Los 50 comodines y los 13 jefes son dibujos originales de 16×16 en `components/shared/joker-drawings.ts` (una letra por color; un test exige uno por id); el jefe se ve en la elección de ciega, en la partida y en Progreso. Con esto el rediseño está completo.
- **Hecho (pendiente de revisión y de prueba en dispositivo):** Fase 7 (más modos) en la rama `feat/game-modes` (2026-12-24, apilada sobre `fix/panel-height-and-app-name`, PR 13). Pantalla `/modes` («Más modos» en el menú, debajo de «Jugar con semilla»): 5 mazos y 4 dificultades como datos en `roguelike/modes.ts` (`buildRunConfig`), modo infinito tras ganar (`continueEndless`) y desafío diario local (`src/daily/daily.ts`, un intento por día UTC, sin tabla de posiciones). El guardado sigue en la versión 6. Diseño, balance y checklist en `docs/superpowers/specs/2026-12-24-fase7-modos-design.md`.
- **Probado en el Galaxy A56 (2026-12-24, APK de EAS):** rediseño pixel art, tienda, sobres, elección de ciega, «Más modos», progreso, ajustes, perfil y la mesa con reconexión. Corregidos: cierre de la app en la mesa (animaciones de salida de Reanimated 4.5.1; ahora 4.5.5 y `still` en las cartas de la mesa), teclado sobre la semilla, «Lateral» sin all-in y cartas desplazadas al reconectar. Sin probar: desafío diario, infinito, tutorial completo y sonidos.
- **Hecho (pendiente de prueba en dispositivo):** «Jugar con semilla» deja elegir mazo y dificultad, y «Copiar semilla» los incluye (`shareCode`/`parseShareCode` en `src/game/seed.ts`), en la rama `feat/seed-with-setup` (2026-12-24).
- **Hecho (pendiente de prueba en dispositivo):** manos secretas en la rama `feat/secret-hands` (2026-12-24): Repóker, Full de color y Repóker de color (`SECRET_HANDS`/`RUN_HANDS` en `hands/hand-category.ts`; Hold'em sigue con `HAND_CATEGORIES`). Necesitan cartas repetidas; no salen en la ayuda ni en los niveles hasta jugarlas, y su estudio solo se ofrece después (así las semillas de antes dan la misma tienda). El guardado sigue en la versión 6: `upgradeRun` completa las runs viejas. Simulador: 33 de 100, igual que antes.
- **Hecho (pendiente de prueba en dispositivo):** comodines que copian en la rama `feat/copy-jokers` (2026-12-24): «Espejo» (el de su derecha) y «El Suplente» (el primero de la fila), raros, con `copies` en `JokerDefinition` y `copiedJoker` en el motor. Copian solo los efectos de puntaje y las repeticiones, no el dinero de fin de ronda ni las manos extra. Ya son 52 comodines; al haber 8 raros, cambia qué raro sale en algunas semillas. Simulador: 46 de 150.
- **Hecho (pendiente de prueba en dispositivo):** sellos en la rama `feat/card-seals` (2026-12-24): Dorado (+$3 al puntuar), Eco (se repite), Cambio (+$2 al descartar) y Estudio (en la mano al ganar la ciega, da el estudio de la mano ganadora). Uno por carta, aparte de la mejora; datos en `SEALS` y se ponen con 4 consumibles nuevos (`stamp_*`, ya son 29). `RunCard.seal` es opcional: el guardado sigue en la versión 6. Cambian los consumibles que ofrecen las semillas de antes. Simulador: 40 de 150.
- **Siguiente:** probar la 4a, la 4c, la 4d y de la 5a a la 5f y la 6a y la 6b en el Galaxy A56; luego la revisión del roguelike contra Balatro.
  - Deuda técnica de la 5c: los pasos de suerte y de edición no llevan marca propia en el escenario (se leen como un bonus cualquiera); el color de la etiqueta flotante del riel depende del texto (con ↻ delante un `+$` sale con el color de fichas); una mano con más de ~27 pasos pasa de 2,5 s (mínimo de 90 ms por paso); el contador de suerte del simulador y de la propiedad cuenta también el paso de edición; sin ediciones de carta (diferidas a la 5d o después); sin diseño visual formal de las ediciones (rótulo de texto + color del borde, decidido por delegación); las tiradas falladas no se muestran en el escenario; el bot del simulador no ve la suerte al elegir su jugada; `jokerSellValue` y `jokerSlotsFor` usan `DEFAULT_CONTENT` por defecto en la UI.
  - Deuda técnica de la 5b: `Tile` de `DeckSheet` y `CardFace` duplican el dibujo de una carta pequeña; sin animación escalonada ni pulso en las filas del sobre; la hoja del sobre no tiene prueba de "error sin espacio" con un sobre real de varias elecciones (el contenido actual solo tiene sobres de 1 elección; se cubre con estado armado a mano).
- **Deuda técnica conocida:**
  - Mesa móvil (4a): animaciones simplificadas respecto al diseño.
  - Roguelike (5a): `grantMoney` (consumibles que dan dinero) diferido; el `id` de una carta es su identidad, no su cara (la UI nunca debe derivar el palo o el valor del id, porque pintar o subir valor cambia la cara y no el id); el visor del mazo no resalta las cartas modificadas (haría falta un campo nuevo en `RunCard`).
  - Los palos de las cartas se dibujan en SVG (`SuitIcon`): Android dibuja ♥/♦ de texto con la fuente de emoji (siempre rojos). En textos se usa U+FE0E y `Text` los pinta con `NaipesIcons`.
  - Sonidos: sintetizados con `apps/mobile/scripts/generate-sfx.mjs`; falta validarlos de oído en el teléfono.
  - Los tests e2e del server tardan ~30 s (probablemente por el cierre del socket); revisar.
  - Si queda un proceso postgres huérfano sobre `apps/server/.local-db/` (el server murió sin cerrar la BD embebida), el siguiente arranque falla con un error poco claro; hay que matar ese proceso o borrar `.local-db/`.
  - Apagado con una mano sin guardar: los jugadores que se van reciben el aviso `cashOut` con el stack posterior a la mano, pero el store paga al arrancar el stack previo a esa mano (la mano se anula). El wallet es correcto; solo el aviso al cliente puede diferir.
  - Cuentas borradas: el conjunto de ids expulsados (`evicted`) del gateway nunca se vacía (crece una entrada por cuenta borrada hasta reiniciar).
  - `disconnectUser` supone un solo socket por usuario (garantizado por `session:replaced`); si eso cambiara, habría que desconectar todos.
  - La recarga diaria solo mira el saldo del wallet, no las fichas sentadas en mesas (decisión de producto pendiente).
  - Drenado: una mesa degradada (BD caída) al apagar espera el tope completo de `SHUTDOWN_DRAIN_MS` antes de anular la mano (`stopDealing` cancela su reintento de guardado).
  - Los tests de integración del server dejan un handle abierto (Jest no sale solo); el CI corre `pnpm test` sin `--forceExit`: revisar si se cuelga.
  - Los secretos de Supabase (contraseña de la BD y secret key) quedaron expuestos en el chat de la 3c/3d: rotarlos y actualizarlos en Render y en `apps/server/.env`.
