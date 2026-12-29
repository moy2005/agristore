# Plan de mejora: AgriStore (cliente-servidor + IoT)

> Revisión hecha el 2026-12-20 sobre `moy2005/api_back` (Express + MongoDB, Vercel) y `moy2005/front_react` (React + Vite, Netlify).
> Este plan todavía no se ha ejecutado. Regla de oro: **el control IoT debe seguir funcionando al terminar cada fase.**

---

## Estado de avance

| Fase | Estado | Notas |
|---|---|---|
| 0 Contención | ✅ | Infraestructura nueva (Atlas, flespi, Gmail) verificada |
| 1 Monorepo y .env | ✅ | |
| 2 Backend: arquitectura | ✅ | PR #1. OpenAPI pasa a después de la fase 4 (las fases 3 y 4 cambian endpoints) |
| 3 Backend: seguridad | ✅ | Hecho: helmet, límite de body, rate limit, bloqueo de operadores NoSQL, Zod en auth, roles y propiedad, hashes y campos ocultos, restablecimiento de un solo uso, script de admin, logs con pino, Cloudflare Turnstile en registro, login y recuperación, 65 pruebas. Las cookies httpOnly y el token de renovación se completaron en la fase 7 (`docs/sesion-y-errores.md`) |
| 4 IoT | ✅ | Comandos solo por el API (el navegador ya no usa MQTT ni lleva credenciales del broker), lista blanca de comandos, clave por dispositivo (`X-Device-Key`) con modo de transición para el firmware actual, validación de telemetría, historial en time series con TTL de 90 días, simulador y `docs/iot.md`. **Pendiente del lado del firmware:** enviar `X-Device-Key` y, después, activar `IOT_REQUIRE_DEVICE_KEY=true`. Se mantiene `/api` sin versionar: `/api/v1` se decide con la documentación OpenAPI |
| 5 MongoDB | ✅ | `db:check` (índices, tamaño frente a M0), respaldo y restauración, índices del catálogo y del historial, validación en modelos y rutas, listados con filtros y paginación opcional (`X-Total-Count`), compras en transacción con precio del servidor, una reseña por cliente sin datos personales y `docs/base-de-datos.md`. El módulo `empresa` ya se unificó en la fase 2. **Pedidos con carrito:** en la fase 6 |
| 6 Tienda | ✅ | `npm run seed` (12 categorías y 63 productos con ficha técnica), carrito persistente, pago simulado, pedidos en transacción (precio y envío del servidor), Mis pedidos, gestión de pedidos con estados e historial, cancelación que devuelve el stock, reportes (ingresos por mes, más vendidos, stock bajo), contacto propio con Turnstile y campo trampa, y bandeja de mensajes. Los pedidos reemplazan la compra individual. **Imágenes:** propias por producto y por categoría en `/img/productos` e `/img/categorias` (WebP, servidas por la CDN de Netlify); las nuevas se cargan desde el panel |
| 7 Frontend | ✅ | Sesión en cookies httpOnly con renovación rotativa y revocación (sin `localStorage` ni `express-session`), errores `{ message, code }` en todo el API, React 19 y Vite 8, rutas `/cuenta/*` y `/admin/*` con carga diferida, páginas 404, de error y sin acceso, un solo cliente HTTP, contextos CRUD con una fábrica común, 9 dependencias menos, sin CDN y lint en cero. **Pasa a la fase 8:** TanStack Query, formularios con esquemas zod compartidos y carpetas por *feature* (cada página se rehace ahí, así no se reescribe dos veces); alta de usuarios desde el panel; quitar `react-toastify` y unificar los iconos con el sistema de diseño |
| 8 Rediseño | ✅ | Identidad propia, 63 productos con foto, todas las páginas públicas, la cuenta, el panel del invernadero y la administración, en ocho partes (detalle más abajo). Guía en `cliente-agristore/DESIGN.md` |
| 9 SEO técnico | ✅ | Las 84 páginas públicas se escriben como HTML al publicar, con título, descripción, dirección principal, vista previa y datos estructurados propios; `sitemap.xml`, `robots.txt`, estado 404 real y direcciones legibles para categorías y productos. Se comprueba con `npm run revisar-seo`. Detalle en `docs/seo.md` |
| 10 Legal, cookies y analítica | ✅ | Términos, aviso de privacidad (integral y simplificado) y política de cookies como páginas fijas con versión; aceptación al registrarse, guardada con versión y fecha; aviso de cookies con tres respuestas de igual peso y nada medido hasta aceptar; contador propio de productos, carrito, pedidos y cuentas en Reportes > Visitas, y Cloudflare Web Analytics opcional. Sin GA4: el contador propio cubre los eventos sin cookies de terceros. Detalle en `docs/privacidad-y-cookies.md`. **Antes de publicar:** llenar Contenido > Datos legales |
| 11 Rendimiento, accesibilidad y móvil | ✅ | Inicio pasó de 70 a más de 95 en Lighthouse para celular: el invernadero se dibuja en otro hilo y solo cerca de la pantalla, y la escena se prepara sin bloquear. Caché de un año para `assets/`, sin contacto con terceros fuera de los formularios y sin preguntas al servidor de quien no ha entrado. 57 páginas sin hallazgos en axe (WCAG 2.2 AA), foco siempre visible y controles de 44 px o más en celular. Revisión automática en GitHub con pruebas, buscadores y mínimos de Lighthouse. Detalle en `docs/rendimiento-y-accesibilidad.md` |

### Rendimiento: se revisa en cada fase

La velocidad no se deja para el final. Cada fase que toca el cliente mide antes de integrarse:

| Qué | Límite | Hoy |
|---|---|---|
| JavaScript inicial (gzip) | 160 kB; meta de la fase 8: 120 kB | 127 kB |
| Primer contenido del catálogo en celular con red lenta (1.6 Mb/s) | 1.8 s | 0.8 s (antes, 2.6 s: había que esperar a la aplicación y al servidor) |
| Fotos del catálogo en celular | Solo el tamaño que se ve | 12 productos: de 51 a 113 kB según la pantalla (antes, 169 kB siempre) |
| Respuesta al pulsar un botón | Inmediata: el botón dice qué está haciendo | Acceso, registro, recuperación y contacto |
| Datos por página | Solo lo que se muestra | Portada y menú corregidos |
| Lighthouse en celular: rendimiento | 90, revisado en cada cambio | De 96 a 100 en las seis páginas medidas (antes, Inicio 70) |
| Lighthouse: accesibilidad, buenas prácticas y buscadores | 95, 95 y 100 | 100, 100 y 100 |

Hecho: carga diferida por página, sin CDN, verificación de Cloudflare por adelantado y menú sin descargar el catálogo. **Pasa a la fase 8**, junto con el rediseño: fuentes en woff2 (hoy hay 11 declaradas y varias sin uso), imágenes en WebP/AVIF con tamaño fijo, iconos de la portada que apuntan a `/images/*.svg` inexistentes y caché de peticiones con TanStack Query. Lighthouse en CI, la caché de `assets/*` y la revisión final en móvil se hicieron en la fase 11.

Notas técnicas:
- Cuando se agregue la CSP del cliente en Netlify (fase 12), debe permitir `https://challenges.cloudflare.com` en `script-src` y `frame-src`, o el widget de Turnstile no carga.
- El rate limit usa memoria por instancia; en Vercel cada instancia cuenta por separado. Si hiciera falta un límite global, se puede pasar a un store en MongoDB.
- Turnstile usa claves de prueba en desarrollo (`.env.development.local` en el cliente y `TURNSTILE_SECRET_KEY` en el servidor). En Vercel va la clave real; el servidor rechaza las de prueba en producción.
- Al publicar en Netlify (fase 12) hay que definir `API_ORIGIN` con la URL del servidor: el build genera `dist/_redirects` con el reenvío de `/api/*`. Sin esa variable el sitio carga, pero no llega al API. Desde la fase 9 el servidor también debe estar en línea al compilar: primero se publica Vercel y después Netlify.
- La CSP de la fase 12 debe permitir, por su hash, el guion escrito en el `<head>` del inicio (`src/pages/inicio/entradaPrevia.js`).
- La CSP de la fase 12 debe permitir Cloudflare Web Analytics: `https://static.cloudflareinsights.com` en `script-src` y `https://cloudflareinsights.com` en `connect-src`.
- Un producto nuevo entra en el mapa del sitio en la siguiente publicación. En la fase 12 se programa una diaria (Build hook de Netlify).

## 0. Diagnóstico (lo que se encontró)

### 0.0 Estado de la infraestructura (verificado el 2026-12-20)

- **MongoDB Atlas:** el clúster `clustermoy.wfikf.mongodb.net` ya **no existe** (el DNS devuelve "dominio inexistente"). Por eso el backend de Vercel responde `FUNCTION_INVOCATION_FAILED` en todas las rutas. Hay que crear un clúster nuevo (M0 gratis) y repoblar con el seed de la fase 6.
- **Brokers MQTT EMQX** (`m6209e92…` y `raba7554…`): el DNS resuelve, pero no responden en el puerto 8084. Lo más probable es que esos despliegues "dedicated" estén detenidos. Hay que crear un broker nuevo (EMQX Serverless, plan gratis).
- **Front en Netlify:** carga (HTTP 200), pero sin API no muestra datos.
- **Infraestructura nueva (2026-12-21):** MongoDB Atlas M0 (`agristore`, base `agristore_dev` en local) verificado. Broker MQTT: **flespi** (plan gratis, `wss://mqtt.flespi.io:443`, el token va como usuario y la contraseña queda vacía, ACL por token limitado a `mi/topico/#`) verificado con publicación y suscripción. Se descartaron EMQX (su consola bloquea la región) y HiveMQ Cloud Serverless (se retira el 2026-12-31). Gmail con contraseña de aplicación nueva, verificado.
- Conclusión: hoy la tienda y el control IoT **no funcionan en producción**. La fase 0 pasa a ser "restaurar con infraestructura nueva y credenciales nuevas".

### 0.1 Críticos de seguridad (atender ANTES que todo lo demás)

| # | Hallazgo | Dónde | Riesgo |
|---|---|---|---|
| C1 | URI de MongoDB Atlas **con usuario y contraseña** en el código | `api_back/src/db.js` | Cualquiera puede leer, borrar o modificar toda la base |
| C2 | Contraseña de aplicación de Gmail en el código, y además se imprime en consola | `src/config.js`, `src/libs/nodemailer.js` | Envío de correos desde tu cuenta (phishing) |
| C3 | `TOKEN_SECRET = 'some secret key'` fijo | `src/config.js` | Cualquiera puede firmar un JWT con `role: "admin"` |
| C4 | Credenciales MQTT en el backend **y en el bundle público del front** (`.env` subido a GitHub, `useMqtt.js`) | ambos repos | Cualquiera puede controlar riego/ventiladores/ventana de cualquier dispositivo |
| C5 | `PUT /api/users/:id` y `PUT /api/:id` sin comprobar dueño ni rol; acepta `role` y `password` | `auth.routes.js`, `updateUser` | Un cliente se convierte en admin; la contraseña se guarda **en texto plano** |
| C6 | `POST /register` acepta `role` del body | `register` | Registro directo como admin |
| C7 | `GET /api/users/:id` público y devuelve el documento completo | `getUser` | Fuga de hash de contraseña, palabra secreta, teléfono |
| C8 | Rutas MQTT (`/connect`, `/subscribe`, `/publish`, `/control-actuador`) sin autenticación | `mqtt.routes.js`, `dispositivos.routes.js` | Publicar a cualquier tópico desde internet |
| C9 | `POST /estado-dispositivo` y `/historial-acciones` sin autenticación del dispositivo | rutas IoT | Inyección de lecturas falsas |
| C10 | El registro por código guarda la contraseña **sin hash** (`pendingUser.password`) | `verifyEmailCode` | Contraseñas legibles en la BD |
| C11 | `secretWord` en texto plano, se devuelve al front en login/profile/verify | auth | Bypass de recuperación de contraseña |
| C12 | Precio de compra lo manda el cliente (`totalPrice`), sin transacción ni validación de cantidad | `ventas.controller.js` | Comprar a $0, stock negativo, condiciones de carrera |
| C13 | Sin rate limit, sin anti‑bots, sin `helmet`, sin sanitización de filtros (inyección NoSQL en `forgot-password`, `verify-keyword`, etc.) | global | Fuerza bruta, enumeración de usuarios, spam de correos |
| C14 | Tokens de recuperación reutilizables durante 1 h y firmados con el mismo secreto que la sesión | `forgot_password`, `reset_password` | Reuso del enlace |

> Como estos secretos están en el **historial de git**, no basta con borrarlos: hay que **rotarlos** (cambiar contraseñas) y publicar repos con historial limpio (ver fase 12).

### 0.2 Errores funcionales y de arquitectura

**Backend**
- `connectDB()` se llama dos veces (`index.js` y `app.js`); `app.listen(4000)` fijo; en Vercel la app debería exportarse como función, no escuchar un puerto.
- `express-session` + `connect-mongo` en serverless y con front en otro dominio (netlify.app ↔ vercel.app): la cookie es de terceros y los navegadores la bloquean → el registro con código falla de forma intermitente.
- Dos clientes MQTT distintos con **dos brokers distintos** (`m6209e92…` en `mqttService.js` y en el front, `raba7554…` en `mqttController.js`). `getSensorData` añade un listener por petición (fuga de memoria) y la promesa puede no resolverse nunca (timeout en Vercel).
- `dispositivos.routes.js` se monta dos veces (`/api` y `/api/actuadores`).
- Ruta comodín `router.put('/:id')` en auth: captura cualquier `PUT /api/<algo>`.
- Errores de lógica: `if (User.isVerified)` (usa el modelo, no el usuario); `forgot_password` y `send_link` duplicados; `crypto` instalado como paquete npm (es nativo de Node); `cloudinary` instalado y sin usar; `multer.js` vacío.
- Sin manejador de errores global, sin 404 JSON, sin paginación, sin índices declarados, respuestas inconsistentes (`[“msg”]` vs `{message}`).
- `package.json` se llama `mern-crud-auth`; sin scripts `start`/`test`/`lint`; sin `.env.example`; sin README.

**Frontend**
- `.env` subido al repo; URL del API fija en `api/axios.js`; token en `localStorage` y se imprime en consola (101 `console.log`/`localStorage` en total).
- Ruta `/politicas` duplicada (pública y admin): la de admin nunca se alcanza.
- Sin ruta 404 (`*`).
- Favicon apunta a `./src/img/logo.png` → roto en producción.
- 12 tipografías decorativas (KATANA, Panic, Snow Blue…) **duplicadas** en `public/fonts` y `src/fonts` (≈3,4 MB). Imágenes duplicadas; `riego.jpg` pesa 600 KB.
- Dos CSS por CDN bloqueando el render (Font Awesome, Animate.css) + 4 librerías de iconos + 3 de alertas/modales (antd, sweetalert2, react-toastify, react-modal) + `date-fns` beta y `dayjs` a la vez.
- 11 contextos anidados que cargan datos al iniciar aunque la página no los use.
- Páginas vacías/simuladas: `OrdersPage`, `ManageOrdersPage`, `ReportsPage`, `OffersPage` (≈11 líneas cada una). Contacto sin envío real.
- 5 `<img>` sin `alt`; `lang="en"` en un sitio en español; sin meta descripción, Open Graph, sitemap ni robots.
- CSS global por página (17 000+ líneas en 26 archivos) con colisiones de clases.
- README es la plantilla de Vite.

---

## 1. Decisiones técnicas (con justificación)

| Tema | Decisión | Por qué |
|---|---|---|
| **Prisma** | **No implementarlo.** Mantener Mongoose y mejorarlo. | Prisma 7 no soporta MongoDB (hay que quedarse en Prisma 6), y Mongoose ya está integrado, soporta colecciones *time series*, transacciones y validación de esquema. Migrar no aporta valor y añade riesgo. Se documenta como ADR. |
| **Estructura de repos** | **Monorepo `agristore/` (decidido)** con `cliente-agristore/` y `servidor-agristore/`. Cada carpeta conserva su `package-lock.json` (sin npm workspaces por ahora, para que Netlify y Vercel instalen igual que antes); el `package.json` raíz solo tiene atajos. | Una sola carpeta con el nombre del proyecto, una documentación, un CI. Netlify y Vercel permiten elegir *Base directory / Root directory* por subcarpeta. Repo nuevo = historial limpio sin secretos. |
| **Comunicación front ↔ back** | Netlify hace de proxy: `/api/*` → backend de Vercel. | El navegador ve un solo origen: las cookies `httpOnly; Secure; SameSite=Lax` funcionan, desaparecen problemas de CORS y de cookies de terceros. Gratis. |
| **Sesión** | JWT de acceso corto (15 min) en cookie `httpOnly` + refresh token rotativo (7 días) guardado con hash en BD. Eliminar `express-session`. | Funciona en serverless, sin `localStorage`, revocable. |
| **Registro con código** | Colección `pending_registrations` con TTL (10 min), contraseña ya con hash y código con hash. | Sustituye la sesión, que no funciona entre dominios ni en serverless. |
| **IoT / MQTT** | Unificar en **un solo broker EMQX** (verificar cuál sigue vivo). Comandos siempre pasan por el backend (que verifica que el dispositivo es del usuario). El navegador se suscribe a telemetría con credenciales **de solo lectura limitadas por ACL** al tópico de sus dispositivos (JWT de EMQX si el plan lo permite; si no, usuario por dispositivo). El ESP32 se autentica con una clave por dispositivo. | Elimina el control abierto. **Los nombres de tópico actuales (`mi/topico/...`) se mantienen** mientras no se tenga el firmware del ESP32 para reflashearlo (el firmware no está en los repos). |
| **Server state en el front** | TanStack Query en lugar de 11 contextos. Un solo `AuthContext`. | Caché, reintentos, carga bajo demanda. |
| **Rediseño** | **Impeccable** (no taste-skill). | Impeccable cubre app + dashboard IoT + panel admin + sistema de diseño (`DESIGN.md`); taste-skill está orientado a sitios corporativos de marketing. |
| **Estilos** | Tailwind CSS v4 + tokens del sistema de diseño; quitar antd, sweetalert2, react-modal, animate.css, Font Awesome, remixicon. Mantener una librería de iconos (lucide) y un sistema de toasts (sonner). | Menos peso, coherencia, contraste controlado. |
| **Analítica** | Cloudflare Web Analytics (gratis, sin cookies). GA4 solo opcional y detrás del consentimiento. | Sin cookies no se necesita consentimiento para analítica; el banner queda para lo opcional. |
| **Anti‑spam** | Cloudflare Turnstile (gratis) + honeypot + rate limit por IP y por cuenta. | Sin CAPTCHA molesto, verificado en el servidor. |
| **Imágenes de productos** | Cloudinary (plan gratis, ya instalado) con `f_auto,q_auto,w_*`. | Compresión y formato AVIF/WebP automáticos, `srcset`. |
| **Correo** | Mantener Gmail SMTP vía variables de entorno (o Resend, plan gratis, como opción). Plantillas HTML. | Sin coste. |
| **TypeScript** | Opcional, al final (fase 13). Primero JSDoc + `checkJs`. | Mejora calidad sin bloquear el resto. |

---

## 2. Estructura objetivo

```
agristore/
├── README.md
├── LICENSE
├── SECURITY.md
├── CHANGELOG.md
├── package.json              # npm workspaces + scripts globales
├── .github/
│   ├── workflows/ci.yml      # lint, test, build, gitleaks, audit, enlaces, Lighthouse
│   └── dependabot.yml
├── docs/
│   ├── arquitectura.md
│   ├── api.md  (+ openapi.yaml)
│   ├── base-de-datos.md
│   ├── iot.md                # tópicos, payloads, contrato con el firmware
│   ├── seguridad.md
│   ├── despliegue.md
│   ├── variables-de-entorno.md
│   ├── pruebas.md
│   ├── diseño.md  (DESIGN.md de Impeccable)
│   └── adr/                  # decisiones (Prisma, monorepo, sesión, MQTT…)
├── cliente-agristore/
│   ├── .env.example
│   ├── netlify.toml          # build, proxy /api, headers, HSTS, CSP
│   ├── public/  (favicon.svg, icons, robots.txt, sitemap.xml, og-image, fonts woff2)
│   └── src/
│       ├── app/              # router, providers, layout, rutas lazy
│       ├── features/
│       │   ├── auth/  catalogo/  carrito/  pedidos/  iot/  empresa/  admin/  legal/
│       │   │   └── {api, components, hooks, pages, schemas}
│       ├── shared/  {ui, lib, hooks, seo, analytics, consent}
│       ├── styles/  (tokens + base)
│       └── config/env.js     # valida import.meta.env
└── servidor-agristore/
    ├── .env.example
    ├── vercel.json
    ├── api/index.js          # handler serverless (exporta app)
    ├── scripts/  (seed.js, crear-admin.js, export-backup.js)
    ├── src/
    │   ├── app.js            # sin listen
    │   ├── server.js         # solo desarrollo local
    │   ├── config/env.js     # valida process.env con zod
    │   ├── db/connection.js  # conexión cacheada para serverless
    │   ├── middlewares/  (auth, requireRole, validate, rateLimit, deviceAuth, errorHandler, notFound)
    │   ├── modules/
    │   │   ├── auth/  usuarios/  catalogo/ (productos, categorías)
    │   │   ├── pedidos/  empresa/ (misión, visión, políticas, FAQ, ubicación, redes)
    │   │   └── iot/ (dispositivos, telemetría, acciones, mqtt)
    │   │       └── {*.routes.js, *.controller.js, *.service.js, *.schema.js, *.model.js}
    │   └── libs/  (jwt, mailer, mqtt, cloudinary, logger)
    └── tests/  (unit, integration, security)
```

API versionada en `/api/v1` (con alias temporal `/api` para no romper el ESP32 hasta actualizarlo).

---

## 3. Fases de trabajo

Cada fase termina con: pruebas en verde, build correcto, **prueba manual del control IoT** (leer sensores + accionar riego/ventilador/ventana) y un commit/PR que haces tú.

### Fase 0 — Contención y línea base (urgente)
**Hecho:** carpeta `agristore/` creada con el código actual sin historial; secretos sacados del código a `.env` (ignorado por git) con `.env.example`; `FRONTEND_URL` separado de `CLIENT_URL` (los enlaces de los correos de recuperación salían rotos porque usaban la lista completa de orígenes); `TOKEN_SECRET` y `SESSION_SECRET` nuevos y aleatorios en local; build del cliente verificado.
**Pendiente (lo haces tú):** crear el clúster nuevo de Atlas y el broker EMQX nuevo, generar una contraseña de aplicación de Gmail nueva y revocar la anterior, y poner los valores en los `.env` y en los paneles de Netlify y Vercel.

1. **Rotar** (lo haces tú en cada panel): contraseña del usuario de MongoDB Atlas, contraseña de aplicación de Gmail, credenciales MQTT de EMQX; generar `JWT_SECRET`/`REFRESH_SECRET` aleatorios.
2. Atlas: usuario con permisos mínimos (`readWrite` solo en `AgriStore`), revisar *Network Access*, bases separadas `agristore_dev` y `agristore_prod`.
3. Verificar cuál broker MQTT está vivo; documentar tópicos y payloads reales que usa el ESP32 (leyéndolos del front/back).
4. Pruebas de humo de la versión actual (Playwright) que registren cómo funciona hoy: login, catálogo, dashboard IoT, envío de comando. Sirven de red de seguridad.
5. Exportar respaldo de la BD actual (`mongodump`/script).

### Fase 1 — Monorepo, nombres y entorno
- Crear `agristore/` con `cliente-agristore/` y `servidor-agristore/`; renombrar paquetes (`@agristore/cliente`, `@agristore/servidor`).
- `.env.example` en ambos; `.env` fuera de git; validación de variables con zod al arrancar (falla rápido si falta algo).
- Front: solo variables `VITE_*` públicas (URL del API relativa `/api`, clave pública de Turnstile, token de analítica). **Nunca** credenciales.
- Back: `MONGODB_URI`, `JWT_SECRET`, `REFRESH_SECRET`, `MAIL_*`, `MQTT_*`, `CLOUDINARY_*`, `TURNSTILE_SECRET`, `FRONTEND_URL`, `NODE_ENV`, `DEVICE_KEY_PEPPER`.
- ESLint + Prettier compartidos, `.editorconfig`, Node 22 LTS fijado (`engines`, `.nvmrc`).

### Fase 2 — Backend: arquitectura y errores
- Reorganizar por módulos (estructura de la sección 2), capa *service* separada del controlador.
- `app.js` sin `listen`; `api/index.js` para Vercel; conexión Mongoose **cacheada** en `globalThis` (evita abrir conexiones en cada invocación).
- Manejador global de errores + 404 JSON + formato único de respuesta `{ ok, data | error: { code, message } }`.
- Logger (pino) sin datos sensibles; eliminar `console.log` de tokens/credenciales.
- Quitar duplicados (`connectDB`, rutas montadas dos veces, `forgot_password`/`send_link`), corregir `User.isVerified`, quitar paquete `crypto`, limpiar comentarios basura.
- `GET /api/v1/health` (estado de API, BD y broker).
- OpenAPI (`docs/openapi.yaml`) + Swagger UI solo en desarrollo.

### Fase 3 — Backend: seguridad por capas
- `helmet`, `app.set('trust proxy', 1)`, CORS con lista blanca desde env, límite de tamaño del body.
- `express-rate-limit`: login, registro, recuperación, verificación de código, contacto, comandos IoT.
- Mongoose `sanitizeFilter: true` + esquemas zod **estrictos** en todos los endpoints (body, params, query); validar `ObjectId`.
- Middleware `requireRole('admin')` y comprobación de **propiedad** (usuarios solo editan su perfil; dispositivos solo de su dueño).
- Usuarios: `password` y `secretWord` con `select: false`; `secretWord` con hash; nunca devolverlos. `updateUser` sin `role` salvo admin, contraseña solo por endpoint dedicado con contraseña actual.
- Registro: rol forzado a `cliente`; código de verificación con hash, 6 dígitos, intentos máximos.
- Recuperación: token aleatorio de un solo uso (hash en BD, expira 30 min), respuesta genérica (sin enumeración de usuarios). La palabra secreta se retiró en la fase 8: quien la adivinara obtenía el enlace para cambiar la contraseña.
- Sesión: cookies `httpOnly` (acceso + refresh rotativo), logout que revoca.
- Turnstile verificado en servidor en registro, login (tras fallos), recuperación y contacto.
- Primer admin solo por script (`npm run crear-admin`), nunca por API.

### Fase 4 — IoT: asegurar sin romper
- Un solo módulo `libs/mqtt.js` (un cliente, `wss://` siempre, reconexión, sin listeners por petición).
- `POST /api/v1/iot/dispositivos/:id/comandos` (autenticado + dueño + lista blanca de actuadores y comandos válidos: `servo`, `riego`, `ventilador`, `ventilador/speed` 0‑100…). Se eliminan `/connect`, `/subscribe`, `/publish` públicos.
- ESP32 → API: cabecera `X-Device-Key` (clave por dispositivo, guardada con hash) en `/estado-dispositivo` y `/historial-acciones`; ruta antigua aceptada temporalmente y marcada *deprecated*.
- Telemetría en colección **time series** de MongoDB + índice TTL (p. ej. 90 días) + agregaciones para estadísticas.
- Broker: ACL por usuario/dispositivo; el navegador solo lectura de sus tópicos. Si el plan de EMQX no permite ACL dinámica, el front obtiene la última lectura vía API con *polling* corto como respaldo.
- Simulador de dispositivo (`scripts/simulador-esp32.js`) que publica lecturas como el ESP32 real, para probar y demostrar sin hardware.
- `docs/iot.md`: diagrama, tópicos, payloads, códigos de comando y cómo cambiar el firmware cuando se quiera migrar a tópicos `agristore/{deviceId}/...`.

### Fase 5 — MongoDB: verificación y mejoras
- Script `npm run db:check`: conecta, hace `ping`, lista colecciones, cuenta documentos, verifica índices.
- Índices: `users.email` único (minúsculas), `dispositivos.macAddress` único, `productos` (texto en nombre/descripción, `categoria`, `precio`), `pedidos.usuario + createdAt`.
- Esquemas con validación (`min`, `enum`, `trim`, `lowercase`), `timestamps`, `toJSON` que oculta campos internos.
- Consultas con `.lean()`, proyecciones y **paginación** en listados.
- Pedidos con **transacción** (descuento de stock atómico con `$inc` y condición `stock >= cantidad`); precio calculado en servidor.
- Reseñas: una por usuario y producto; rating promedio recalculado en servidor.
- Unificar el contenido institucional (misión, visión, políticas, FAQ, ubicación, redes) en un módulo `empresa` sin cambiar los endpoints que usa el front hasta migrarlo.
- Script de respaldo/exportación (el plan gratuito M0 no tiene backups automáticos).

### Fase 6 — Catálogo real para la tienda
- `npm run seed`: categorías (fertilizantes, sustratos, semillas, control de plagas, riego, herramientas, invernadero, kits IoT) y 25‑40 productos con descripción, ficha técnica (composición NPK, presentación, dosis), precio, stock e imágenes con licencia libre subidas a Cloudinary.
- Flujo completo: catálogo con filtros y búsqueda → detalle → **carrito** → checkout (pago simulado, sin pasarela) → pedido → “Mis pedidos” (cliente) y gestión de pedidos con estados (admin) → reportes básicos (ventas por mes, productos más vendidos, stock bajo).
- Contacto funcional (endpoint propio o Netlify Forms con su filtro de spam).

### Fase 7 — Frontend: arquitectura y errores
- Actualizar a React 19 (metadatos nativos `<title>`/`<meta>`), Vite estable actual, React Router 7 en modo datos, TanStack Query, React Hook Form + zod (reutilizando los esquemas).
- Estructura por *features*; rutas con `lazy()` (código dividido por página).
- Arreglar `/politicas` duplicada (admin pasa a `/admin/politicas`), prefijo `/admin/*` para todo el panel, `/cuenta/*` para el cliente.
- Ruta `*` → página 404 propia; página de error para fallos de API.
- Cliente HTTP único con manejo de 401 → refresh → reintento; sin `localStorage` para tokens; quitar todos los `console.log`.
- Quitar dependencias redundantes (antd, sweetalert2, react-modal, react-toastify, react-icons, remixicon, js-cookie, dayjs, date-fns beta, CDNs).
- Hook `useMqtt` reescrito: una conexión, limpieza al desmontar, credenciales obtenidas del backend, estado “sin conexión” visible.

### Fase 8 — Rediseño con Impeccable + identidad

Diseño aprobado el 2026-12-22. Se construye e integra por partes:

| Parte | Contenido | Estado |
|---|---|---|
| A | Colores, letras, logotipo, iconos, menú, pie, página 404, inicio con entrada animada y «Tu invernadero» | ✅ |
| B | Tienda: catálogo con filtros, producto con reseñas, ofertas con fecha y carrito, con TanStack Query. Cliente HTTP y avisos propios en lugar de axios y react-toastify: JavaScript inicial de 155 a 133 kB (gzip) | ✅ |
| C | Entrar, crear cuenta y recuperar contraseña con escenas animadas. Se retiró la palabra secreta: la recuperación solo es por correo, con enlace de un solo uso | ✅ |
| D | Nosotros, Contacto, Ubicación, Preguntas y Políticas. El mapa usa OpenStreetMap con los colores de la tienda y sin clave; los textos iniciales se cargan con el seed y se editan en el panel | ✅ |
| E | Cuenta del cliente: pedidos con seguimiento, datos (cambiar el correo pide la contraseña) y finalizar compra. Panel del invernadero que confirma cada cambio con lo que reporta el equipo, gráficas de 24 horas, historial y ajustes | ✅ |
| F | Administración con menú propio: pedidos, productos con fotos y ofertas, categorías con imagen y orden, usuarios, dispositivos, mensajes y contenido (incluida la ubicación con marcador). Las fotos se recortan y comprimen en el navegador y suben directo a Cloudinary con permiso firmado. Se retiraron el panel anterior y sus contextos | ✅ |
| G | Inicio del administrador con lo más importante en grande y reportes de ventas, productos, clientes e inventario por año o últimos 12 meses, con gráficas de línea con volumen y comparación de hasta tres categorías. Se exportan a PDF con diseño y a Excel con fórmulas, eligiendo secciones, gráficas o tablas, y con opción de ocultar los nombres de los clientes. El generador del PDF solo se descarga al usarlo | ✅ |
| H | Páginas de error y sin acceso con el diseño nuevo; se retiraron los últimos estilos anteriores y `react-icons`. Las fotos se descargan según el tamaño de la pantalla y las escenas en AVIF. `crear-admin` oculta la contraseña y la pide de nuevo si no cumple. Revisión de todas las páginas en celular, tableta y escritorio. Guía de diseño en `cliente-agristore/DESIGN.md` | ✅ |

Alcance:
- Ejecutar Impeccable para: dirección visual, sistema de diseño (`DESIGN.md`: color, tipografía, espaciado, componentes), y luego páginas públicas, tienda, dashboard IoT y panel admin.
- Tipografía: 1 familia de texto + 1 de títulos, *variable* y autoalojadas en woff2 con `font-display: swap` (sustituyen las 12 fuentes decorativas).
- **Una sola llamada a la acción por página** (inicio: “Ver catálogo”; producto: “Añadir al carrito”; dashboard: el control principal; etc.).
- **Nuevo nombre/logo** (lo eliges tú en esa fase; se presentarán bocetos SVG):
  - Mantener **AgriStore** con logotipo nuevo: brote cuyas hojas forman ondas de señal (tienda + IoT).
  - **Surco**: corto, agrícola, memorable; isotipo de surcos que se convierten en barras de señal.
  - **Brota**: verbo, fresco; isotipo de semilla con nodo de conexión.
  - **AgroNodo**: enfatiza el control IoT; isotipo de hoja con circuito.
  - Paleta base: verde profundo (cultivo), ocre/tierra (suelo), un acento para estados IoT; validada AA.
- Favicon completo: `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` (180), iconos 192/512, `site.webmanifest`, `theme-color`.

### Fase 9 — SEO técnico
- `lang="es-MX"`; título y meta descripción **únicos por ruta**; canonical; Open Graph y Twitter Card con imagen 1200×630.
- Datos estructurados JSON‑LD: `Organization`/`Store` (inicio), `Product` + `Offer` + `AggregateRating` (detalle), `BreadcrumbList`, `FAQPage` (preguntas frecuentes), `LocalBusiness` (ubicación).
- `robots.txt` (bloquea `/admin`, `/cuenta`, `/api`) y `sitemap.xml` **generado en el build** a partir de rutas públicas y productos del API.
- Pre-renderizado de las páginas públicas estáticas (inicio, nosotros, legales, FAQ) para que los buscadores vean contenido sin ejecutar JS.
- `noindex` en login, registro, panel y páginas de error.

### Fase 10 — Legal, cookies y analítica
- Páginas: **Aviso legal / Términos y condiciones**, **Aviso de privacidad** (integral y simplificado, conforme a la LFPDPPP de México de 2025; datos que se recogen, finalidades, derechos ARCO, transferencias, responsable y contacto), **Política de cookies**. Enlazadas desde el pie, registro y checkout (casilla de aceptación en registro).
- Banner de cookies: aceptar / rechazar / configurar, con la misma prominencia; rechazado por defecto; guarda la elección; GA4 (si se usa) solo carga tras aceptar.
- Cloudflare Web Analytics + eventos clave (vista de producto, añadir al carrito, pedido, registro) sin datos personales.
- Contenido de “Políticas” administrable se mantiene, pero los textos legales base son páginas fijas versionadas.

### Fase 11 — Rendimiento, accesibilidad y móvil
- Imágenes: AVIF/WebP, `width/height` explícitos, `loading="lazy"` salvo la principal, `srcset`; `riego.jpg` de 600 KB → < 80 KB.
- Presupuesto Lighthouse en CI: Rendimiento ≥ 90, Accesibilidad ≥ 95, Buenas prácticas ≥ 95, SEO 100 (móvil).
- Caché: `assets/*` con `Cache-Control: immutable`; precarga de la fuente principal.
- Accesibilidad: `alt` en todas las imágenes (descriptivo en productos, vacío en decorativas), contraste AA verificado con axe, foco visible, navegación por teclado del dashboard, etiquetas en formularios, `prefers-reduced-motion`.
- Diseño *mobile-first*; probado a 360, 768, 1024 y 1440 px; dashboard IoT usable con el pulgar.

### Fase 12 — HTTPS, cabeceras y despliegue
- **Netlify** (`netlify.toml`): base `cliente-agristore`, proxy `/api/*`, redirección http→https forzada, HSTS (`max-age=31536000; includeSubDomains`), CSP (permitiendo solo el propio origen, Cloudinary, Turnstile, analítica y el `wss://` del broker), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.
- **Vercel**: root `servidor-agristore`, variables de entorno por entorno (Preview/Production), región cercana a Atlas.
- Enlaces rotos: `lychee` en CI sobre el sitio construido + revisión de rutas internas.
- **Repos**: crear repo nuevo `agristore` (historial limpio) y archivar `api_back` y `front_react` con un aviso que apunte al nuevo; o, si prefieres conservarlos, renombrarlos a `servidor-agristore` / `cliente-agristore` (GitHub redirige el nombre viejo), aunque el historial seguiría conteniendo los secretos ya rotados. Reconectar Netlify y Vercel al repo nuevo. Los comandos de git te los doy yo y los ejecutas tú.

### Fase 13 — Calidad continua (opcional)
- Migración gradual a TypeScript.
- Dependabot + revisión mensual de dependencias.
- Monitoreo de errores (Sentry, plan gratis) y *uptime* del endpoint `/health`.

---

## 4. Pruebas de seguridad por módulo

Se ejecutan **al terminar cada módulo**, no al final. Herramientas: Vitest + Supertest + `mongodb-memory-server` (API), Playwright (E2E), OWASP ZAP (escaneo sobre Preview de Vercel/Netlify), gitleaks, Semgrep, `npm audit`/OSV‑Scanner.

| Módulo | Pruebas |
|---|---|
| **Autenticación** | Fuerza bruta (rate limit y bloqueo), enumeración de usuarios (respuestas y tiempos iguales), inyección NoSQL (`{"email":{"$ne":null}}`), JWT manipulado / `alg:none` / expirado / firmado con otro secreto, reuso de token de recuperación, código de verificación por fuerza bruta, fijación de sesión, cookies con `HttpOnly/Secure/SameSite`. |
| **Usuarios** | IDOR (editar/leer otro usuario), escalada de rol por `role` en body (registro, update), *mass assignment*, campos sensibles en respuestas, borrado del último admin. |
| **Catálogo** | Escritura sin rol admin, validación de precios/stock negativos, XSS almacenado en nombre/descripción/reseñas, subida de archivos (tipo, tamaño, contenido), paginación abusiva (`limit=100000`). |
| **Pedidos** | Manipulación de precio, cantidades negativas o decimales, condición de carrera con compras simultáneas (stock), ver pedidos ajenos, cambio de estado por cliente. |
| **IoT** | Comando a dispositivo ajeno, comando/actuador fuera de lista blanca, telemetría sin `X-Device-Key` o con clave de otro dispositivo, *flood* de comandos, ACL del broker (publicar/suscribirse a tópicos de otro usuario con las credenciales del navegador), credenciales ausentes del bundle (`grep` del `dist/`). |
| **Empresa/contenido** | Escritura sin admin, XSS en textos administrables. |
| **Formularios** | Spam sin token Turnstile, honeypot, rate limit, cabeceras de correo inyectadas. |
| **Front/infra** | Cabeceras (CSP, HSTS…) verificadas por test, redirección http→https, CORS rechaza orígenes ajenos, sin secretos en el bundle ni en el repo (gitleaks), mapas de código desactivados en producción, `npm audit` sin vulnerabilidades altas. |

Matriz de autorización (`tests/security/authz.matrix.test.js`): para **cada endpoint** × {anónimo, cliente, otro cliente, admin} se declara el código esperado y se comprueba automáticamente.

---

## 5. Documentación (Markdown)

Escrita como proyecto completo y desplegable por una empresa del sector; sin mencionar su origen ni propósito personal.

- `README.md`: qué es, funcionalidades (tienda + monitoreo y control de invernadero), capturas, arquitectura resumida, stack, arranque local en 5 pasos, enlaces a docs, licencia.
- `docs/arquitectura.md`: diagrama cliente‑servidor‑broker‑dispositivo (Mermaid), flujo de autenticación, flujo de comando IoT.
- `docs/api.md` + `openapi.yaml`: endpoints, autenticación, errores, ejemplos.
- `docs/base-de-datos.md`: modelos, relaciones (diagrama ER), índices, retención.
- `docs/iot.md`: hardware, tópicos, payloads, seguridad del dispositivo, simulador.
- `docs/seguridad.md` + `SECURITY.md`: modelo de amenazas, controles, cómo reportar vulnerabilidades.
- `docs/despliegue.md`: Netlify, Vercel, Atlas, EMQX, Cloudinary, Turnstile, dominios.
- `docs/variables-de-entorno.md`: tabla de cada variable (dónde, obligatoria, ejemplo).
- `docs/pruebas.md`: cómo ejecutar cada suite.
- `docs/diseño.md`: sistema de diseño.
- `docs/adr/0001…`: una decisión por archivo.
- `CHANGELOG.md` (Keep a Changelog + SemVer) y `CONTRIBUTING.md`.

---

## 6. Orden recomendado y checklist

| Orden | Fase | Depende de |
|---|---|---|
| 1 | 0 Contención | — |
| 2 | 1 Monorepo y .env | 0 |
| 3 | 2 Backend arquitectura | 1 |
| 4 | 3 Backend seguridad (+ pruebas auth/usuarios) | 2 |
| 5 | 4 IoT (+ pruebas IoT) | 3 |
| 6 | 5 MongoDB | 2 |
| 7 | 6 Catálogo y pedidos (+ pruebas) | 3, 5 |
| 8 | 7 Front arquitectura | 3 |
| 9 | 8 Rediseño e identidad | 7 |
| 10 | 9 SEO, 10 Legal/analítica, 11 Rendimiento/a11y | 8 |
| 11 | 12 Despliegue, repos, ZAP sobre producción | todo |
| 12 | 5 Documentación (se va escribiendo en cada fase; cierre aquí) | todo |

Checklist de tu lista original → fase: aviso legal (10) · privacidad (10) · cookies (10) · HTTPS (12) · metas (9) · datos estructurados (9) · sitemap/robots (9) · favicon (8) · alt (11) · imágenes comprimidas (11) · velocidad (11) · contraste (8, 11) · móvil (8, 11) · 404 (7) · enlaces rotos (7, 12) · anti‑spam (3, 6) · analítica (10) · una CTA (8) · arquitectura/carpetas (1, 2, 7) · código y errores (2, 7) · actualizar tecnologías (2, 7) · Impeccable (8) · icono nuevo (8) · Prisma (decisión: no) · .env (1) · pruebas de seguridad (4 + cada fase) · documentación (5) · Netlify/Vercel (12) · repos (12) · carpetas cliente/servidor (1) · carpeta única (1) · BD y MongoDB (0, 5).
