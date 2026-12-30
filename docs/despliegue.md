# Publicación

La tienda vive en Netlify y el servidor en Vercel, los dos conectados a la rama `main` de este repositorio.

```mermaid
flowchart LR
    V[Navegador] -- "HTTPS, un solo sitio" --> N[Netlify<br/>páginas y archivos]
    N -- "/api/* + dirección del visitante<br/>firmada con PROXY_SECRET" --> A[Vercel<br/>API]
    E[ESP32] -- "HTTPS + X-Device-Key" --> A
    A --> M[(MongoDB Atlas)]
    A --> B[Broker MQTT]
```

| Archivo | Qué decide |
|---|---|
| `netlify.toml` | Carpeta, comando y versión de Node de la tienda |
| `cliente-agristore/netlify/edge-functions/api.js` | Pasa `/api/*` al servidor |
| `cliente-agristore/netlify/functions/actualizar.js` | Vuelve a publicar cuando cambia el catálogo |
| `cliente-agristore/publicar/cabeceras.js` | Cabeceras de seguridad |
| `servidor-agristore/vercel.json` | Región, tiempo máximo y rutas del servidor. Solo `main` se publica |

## Primera publicación

El orden importa: al compilar, la tienda lee el catálogo del servidor.

### 1. Variables de producción

```bash
cd servidor-agristore
npm run produccion:variables -- --sitio https://tu-sitio.netlify.app
```

Escribe `.env.produccion` a partir de tu `.env`: usa la base `agristore` en lugar de `agristore_dev` y crea claves nuevas. Git lo ignora. El comando avisa si queda algo por llenar, como `TURNSTILE_SECRET_KEY`.

### 2. Cloudflare Turnstile

En [dash.cloudflare.com](https://dash.cloudflare.com) > **Turnstile**, abre el widget:

1. En **Hostname Management** agrega `tu-sitio.netlify.app`. Sin esto los formularios no se verifican.
2. Copia la **Secret Key** en `TURNSTILE_SECRET_KEY` de `.env.produccion`. La **Site Key** va en Netlify.

### 3. MongoDB Atlas

En [cloud.mongodb.com](https://cloud.mongodb.com) > **Network Access** debe existir `0.0.0.0/0`: Vercel no tiene direcciones fijas. La protección es la contraseña del usuario de la base.

### 4. Base de datos

```bash
npm run produccion:admin -- --email correo --nombre Nombre --apellido Apellido --telefono 5512345678
npm run produccion:preparar
```

El primero crea la cuenta que administra la tienda y pide su contraseña. El segundo carga el catálogo y los textos, y crea los índices. Repetirlo no cambia lo que ya se editó en el panel.

### 5. Servidor en Vercel

1. En [vercel.com/new](https://vercel.com/new) importa este repositorio.
2. **Project Name**: el nombre será la dirección, `nombre.vercel.app`.
3. **Root Directory**: `servidor-agristore`. Lo demás ya está en `vercel.json`.
4. **Environment Variables**: pega el contenido completo de `.env.produccion` en el primer campo; Vercel separa las variables.
5. **Deploy**. Después abre `https://nombre.vercel.app/api/health`: debe decir `"status":"ok"`.

### 6. Tienda en Netlify

1. En [app.netlify.com](https://app.netlify.com) > **Add new project** > **Import an existing project**, elige este repositorio.
2. **Project name**: el mismo que usaste en el paso 1. La carpeta y el comando salen de `netlify.toml`.
3. Agrega las variables:

| Variable | Valor |
|---|---|
| `API_ORIGIN` | `https://nombre.vercel.app`, sin `/api` |
| `PROXY_SECRET` | La misma de `.env.produccion` |
| `VITE_TURNSTILE_SITE_KEY` | Site Key de Turnstile |

Solo `PROXY_SECRET` es secreta. Si marcas las otras como secretas, Netlify las encuentra en las páginas, donde deben estar, y detiene la publicación.

### 7. Revisión

```bash
cd cliente-agristore
npm run revisar-publicado -- https://tu-sitio.netlify.app https://nombre.vercel.app
npm run revisar-seo -- https://tu-sitio.netlify.app
```

El primero comprueba HTTPS, cabeceras, conexión con el servidor, verificación anti-bots y que no se vean archivos internos. Si algo falla, dice qué variable revisar. Al final, entra con la cuenta de administración y haz un pedido de prueba.

## Publicaciones siguientes

Fusionar en `main` publica lo que cambió: Vercel, el servidor; Netlify, la tienda, solo si hubo cambios en `cliente-agristore`. Si un cambio toca los dos, el servidor debe seguir atendiendo a la tienda anterior mientras termina la nueva.

Una variable nueva no se aplica sola: en Vercel usa **Redeploy** y en Netlify **Trigger deploy**.

**Volver atrás.** En Vercel, **Deployments** > versión anterior > **Instant Rollback**. En Netlify, **Deploys** > versión anterior > **Publish deploy**.

### Cambios del catálogo

Quien entra a la tienda ve siempre los precios y existencias del momento. Lo que se escribe al publicar es lo que leen los buscadores y las vistas previas de los enlaces. Para mantenerlo al día:

1. En Netlify, **Project configuration** > **Build & deploy** > **Build hooks** > **Add build hook**, con la rama `main`.
2. Copia la dirección en la variable `AVISO_PUBLICAR` y vuelve a publicar.

`actualizar.js` compara lunes, miércoles y viernes a las 3 de la mañana (centro de México) la huella de lo publicado (`/catalogo.txt`) con la del servidor, y publica solo si algo cambió. No es diario porque el plan gratuito de Netlify con créditos incluye 300 al mes y cada publicación gasta 15.

## Seguridad

| Protección | Cómo |
|---|---|
| HTTPS | Netlify y Vercel redirigen `http`; HSTS de un año |
| Contenido permitido | `Content-Security-Policy`: solo guiones propios, Turnstile y, si se usa, Cloudflare Web Analytics. El guion escrito en el inicio se autoriza por su huella, que se calcula al compilar |
| Marcos ajenos | `frame-ancestors 'none'` y `X-Frame-Options: DENY` |
| Permisos del navegador | Cámara, micrófono, pagos y USB apagados. Ubicación, solo para el mapa del panel |
| Otros orígenes | El servidor solo acepta los de `FRONTEND_URL` |
| Archivos internos | En Vercel solo `public/` es visible |

**Un servicio externo nuevo** (mapa, fuente, medición) hay que agregarlo en `publicar/cabeceras.js`; si no, el navegador lo bloquea. `npm run preview` aplica las mismas cabeceras, así que se nota antes de publicar.

### Dirección de quien visita

Los límites de intentos cuentan por dirección IP. Vercel descarta la que le manda un proxy, así que todas las visitas de la tienda parecerían venir de Netlify, y diez contraseñas equivocadas entre todas bloquearían la entrada a todos. Por eso `api.js` manda la dirección en `x-proxy-ip` junto con `PROXY_SECRET`, y el servidor (`ip-real.middleware.js`) la acepta solo si la clave coincide. `GET /api/health` responde `"via":"tienda"` cuando es así.

### Comandos al invernadero

Vercel detiene el proceso entre peticiones y el broker cierra la conexión. El servidor abre una nueva si pasaron más de 30 segundos sin uso, y si un comando falla la cierra: así no puede llegar al equipo minutos después de que el panel avisó que no se envió.

## Vistas previas

Netlify publica una vista previa de cada pull request. Lee el catálogo real, pero los formularios no funcionan: su dirección no está en `FRONTEND_URL`. Así una rama sin revisar no puede crear pedidos. Vercel no publica ramas.

## Mantenimiento

| Cada cuándo | Qué |
|---|---|
| Semana | `npm run produccion:respaldo` en `servidor-agristore`. Atlas M0 no respalda solo. Contiene datos personales: guárdalo en un lugar privado |
| Mes | `npm audit` en las dos carpetas y el consumo en Netlify, Vercel y Atlas |
| Si se filtra una clave | Cámbiala en su servicio y en Vercel. `PROXY_SECRET` se cambia también en Netlify. Cambiar `TOKEN_SECRET` invalida al momento los accesos firmados con la anterior; las sesiones se renuevan solas |

## Problemas frecuentes

| Se ve | Revisa |
|---|---|
| La publicación de Netlify falla con «No se pudo leer…» | `API_ORIGIN` y que `/api/health` responda |
| `/api/health` responde 503 | Acceso `0.0.0.0/0` en Atlas y `MONGODB_URI` |
| `FUNCTION_INVOCATION_FAILED` en Vercel | Falta una variable; **Logs** dice cuál |
| No se puede entrar: `CORS_NOT_ALLOWED` | `FRONTEND_URL` debe ser la dirección exacta de la tienda, sin diagonal final |
| La verificación no aparece o falla | La dirección en **Hostname Management** y que Site Key y Secret Key sean del mismo widget |
| Los correos llevan a otra dirección | `CLIENT_URL` |
