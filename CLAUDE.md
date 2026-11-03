# Alien Ice Cocktails — plataforma de pedidos

Web de pedidos (domicilio, recoger, mesa por QR) + panel de barra (KDS) para Alien Ice Cocktails, Niquía (Bello, Antioquia). Plan aprobado: `~/.claude/plans/sequential-purring-pie.md`.

## Stack

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript `strict`
- Tailwind CSS v4 (tokens en `src/app/globals.css`) · shadcn/ui (Radix)
- 3D: three + @react-three/fiber + drei (carga diferida, tiers de calidad)
- Supabase: Postgres + Auth + Realtime Broadcast + Storage. **Sin Docker**: no usar `supabase start`; se trabaja contra proyectos cloud `dev` y `prod`.
- Zod v4 · Zustand (carrito) · Vitest · Playwright
- Deploy: VPS (Hostinger KVM 2 + Coolify) detrás de Cloudflare; no Vercel (Hobby prohíbe uso comercial). El servidor real lleva `APP_ENV=production` y su firewall solo acepta IPs de Cloudflare (`clientIp` confía en `cf-connecting-ip`). Gestor de paquetes: **npm**.

## Comandos (PowerShell)

```powershell
npm run dev          # servidor local en http://localhost:3000
npm run build        # build de producción
npm run lint         # ESLint (sin warnings)
npm run typecheck    # tsc --noEmit
npm test             # Vitest (dominio)
npm run test:e2e     # Playwright
npm run format       # Prettier
npm run docs:pdf     # regenera docs/Documentacion-Alien-Ice-Cocktails.pdf
npx supabase db push --db-url $env:SUPABASE_DB_URL   # aplica migraciones
```

## Estructura

```
src/app/        rutas delgadas: validan con Zod y llaman servicios de dominio
src/domains/    lógica de negocio por dominio
  <dominio>/*.logic.ts    puro, sin I/O, con tests *.test.ts al lado
  <dominio>/*.schema.ts   Zod compartido cliente/servidor
  <dominio>/*.service.ts  server-only (import "server-only")
  <dominio>/*.repo.ts     acceso a Supabase
src/features/   composiciones de UI cliente (configurador, carrito, checkout, kds)
src/three/      escena 3D (Cup, Liquid, Toppings, Ufo, Starfield, calidad)
src/ui/         sistema de diseño
src/lib/        utilidades transversales (env, money, time, supabase)
supabase/migrations/  SQL versionado · supabase/seed.sql  carta real
```

## Convenciones

- Dinero: enteros COP (`COP` en `src/lib/money.ts`), mostrar con `formatCOP` → `$12.000`.
- Tiempo: siempre `America/Bogota` vía `toLocalClock` (`src/lib/time.ts`). Bogotá no tiene horario de verano.
- Precios, promos, envío, horario y disponibilidad **solo** se calculan en servidor con `quoteOrder` (`src/domains/ordering/order-totals.logic.ts`). El cliente nunca envía precios.
- Estados del pedido: `src/domains/ordering/order-status.logic.ts` es la única fuente de transiciones válidas.
- Nada de lógica de negocio en `ui/` ni `features/`. Sin `any`, sin código muerto.
- Textos en español de Colombia, tono cercano/paisa con humor espacial, sin exagerar.
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`…), pequeños.
- Secretos solo en `.env.local`; documentar toda variable nueva en `.env.example` y en `src/lib/env.ts`.
- Documentación siempre al día: todo cambio importante (diseño, lógica, seguridad, variables, hospedaje, pruebas) se refleja en `docs/fuente/documentacion.html` (incluida la sección de cambios y las cifras) y se regenera el PDF con `npm run docs:pdf` en el mismo commit.

## Marca

- Colores (medidos del logo): `void #000A14`, `void-2 #00140A`, `carbon #2A2A2A` (carta), `neon #00E600`, `alien #32DC6E`, `jungle #00C850`, `lilac #E8A6E6`, `white #FAFAFA`.
- Contraste: texto sobre neón siempre oscuro (blanco sobre neón no cumple AA).
- Tipografía: Unbounded (display), Kaushan Script (acento), Manrope (texto). Self-hosted con `next/font`.

## Decisiones

- Pago al lanzar: efectivo/contraentrega + Nequi/Daviplata con comprobante. Pasarela (Wompi) entra como un `PaymentProvider` más.
- Granizado: 3 toppings gratis, extra $1.000 c/u (configurable); jeringa de shot $2.000.
- 2x1 miércoles: por cada 2 granizados, el de menor precio base sale gratis; extras se cobran.
- Barra: tablet vinculada (usuario Supabase tipo device) + PIN de 4 dígitos por empleado. Admin con correo.
- Vapers fuera de la web; narguile solo en mesa.
- QR de mesa: token HMAC con versión (rotar versión invalida QR impresos).
- Rate limiting en Postgres (`hit_rate_limit`), no en memoria.
- Datos marcados `EJEMPLO` en `supabase/seed.sql` (horarios, zonas, toppings, cuentas) están pendientes de confirmar con el negocio.

## Next.js 16

Lee `AGENTS.md`: esta versión de Next trae cambios importantes; la documentación de referencia está en `node_modules/next/dist/docs/`. Cache Components y Partial Prefetching están activos (`next.config.ts`).

## Rendimiento (cómo medir)
- Este equipo tiene un `benchmarkIndex` de Lighthouse ~140 (un PC normal >1000), ya más lento que un celular de gama media. Medir en local con `--throttling.cpuSlowdownMultiplier=1`; la medición oficial es PageSpeed Insights sobre el sitio publicado.
- La verificación de edad va en el HTML inicial (`<dialog open>` + script de arranque en `<head>`); no reabrirla con `showModal()` porque se repinta y se vuelve el LCP.
- Listas largas de enlaces (`ProductRow`, espectro de sabores) usan `prefetch={false}`.
- El vaso SVG es un sprite (`CupSprite` en el layout del sitio + `<use>`); no duplicar el dibujo por instancia.

## 3D (src/three)
- Niveles de calidad en `quality.ts` (0 = solo SVG, 1 = celular, 2 = escritorio) por señales del equipo; sin `detect-gpu` (descarga datos de un CDN). `PerformanceMonitor` baja el dpr en vivo.
- `useSceneGate` carga el 3D solo con equipo apto + navegador ocioso + contenedor visible; pausa (`frameloop="never"`) fuera de pantalla. El SVG (`CupGlyph`) siempre pinta primero.
- Home: **un solo canvas** (`stage.tsx`, fijo y sin clics) montado por `StageProvider`; el hero (`hero-view`) y el vaso activo de las tarjetas (`cup-view`) dibujan con drei `<View>`. Solo una tarjeta 3D activa a la vez (hover/foco en escritorio, la del centro del carrusel en táctiles).
- Todo lo que importa three (`stage`, `hero-view`, `cup-view`, `configurator-scene`) entra con `next/dynamic` + `ssr:false`: three no va en el bundle inicial. `SceneBoundary` evita que un fallo de WebGL tumbe la página.
- Concepto: el alien del logo (`alien.tsx`, por código) pilota la nave (`ufo.tsx`) y abduce el vaso; con scroll el vaso sube por el rayo.
- `prefers-reduced-motion` no apaga el 3D: lo deja quieto (Windows lo activa al apagar "efectos de animación").
- Sin postprocesado (bloom): el neón sale de materiales emisivos y blending aditivo.
- Etiqueta del vaso: textura generada en canvas con `/brand/logo.png`. Al cambiar `map` después de montar, cambiar la `key` del material (three no recompila el shader).
- Next guarda páginas ocultas con React Activity: el canvas oculto no renderiza y el heap se mantiene estable (probado con 20 montajes). No forzar `forceContextLoss` a mano.
- Imagen de espera del inicio: `npm run render:hero` (con el sitio corriendo) fotografía la escena 3D del hero con fondo transparente → `public/hero/<hex>.webp` + `src/three/hero-posters.json`; `HeroVisual` la muestra en el mismo marco del 3D. Volver a correrlo si cambia el sabor del vaso del inicio.
- Renders por sabor: `npm run render:cups` (con `npm run dev` en otro puerto, `RENDER_BASE_URL`) fotografía el vaso 3D por cada color de la BD → `public/cups/<hex>.webp` + `src/three/cup-renders.json`. Volver a correrlo al agregar sabores.
- Toppings: física simple propia (gravedad + rebote sobre el domo), un `InstancedMesh` por forma. Sin motor de física.

## Panel y barra (F5)
- Rutas: `/panel/ingresar` (admin, correo+contraseña) · `/panel/*` (grupo `(admin)`, layout con `requireAdmin`) · `/barra` (entrada: PIN o vincular) · `/barra/vincular` · `/barra/pedidos` (KDS).
- Autorización SIEMPRE en servidor: cada función exportada de `domains/admin/*.service.ts` y `kitchen.service.ts` empieza con `requireAdmin()` o `requireOperator()`. Mantenerlo así.
- Tablet = usuario de Supabase Auth registrado en `devices`; personal = PIN argon2 en `staff_members` + cookie firmada `alien_staff` (12 h). 5 PIN errados → bloqueo 15 min.
- `src/proxy.ts` (antes "middleware") solo refresca la sesión de Supabase en /panel y /barra.
- Las verificaciones de sesión llaman `connection()`: supabase-js mira la hora y Next 16 exige marcar esas lecturas como por-petición.
- Realtime: la barra escucha el canal privado `kitchen` (RLS en `realtime.messages`); el cliente escucha `order:<token>` (público, token de 128 bits).
- Mutaciones del menú/agotados: `updateTag(CATALOG_TAG)`; de operación: `updateTag(STORE_TAG)`. La primera visita tras el cambio puede ver la versión anterior (el servidor revalida al pedir).
- Primer admin: `npm run admin:create -- correo "Nombre"` (con `$env:ADMIN_PASSWORD`).
- E2E usan `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` de `.env.local` (admin de prueba en la BD de desarrollo) y limpian lo que crean.
