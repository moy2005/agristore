# AgriStore: cliente web

Tienda agrícola y panel de control de invernaderos. React 19, React Router 7 y Vite 8.

## Desarrollo

1. Copia `.env.example` como `.env`.
2. Arranca el servidor en `../servidor-agristore` (puerto 4000).
3. Ejecuta:

```bash
npm install
npm run dev
```

Vite reenvía `/api` al servidor local.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila en `dist/`, escribe las páginas públicas como HTML y genera mapa del sitio, `robots.txt`, `_redirects` y las cabeceras de seguridad |
| `npm run preview` | Sirve `dist/` con las mismas reglas que Netlify |
| `npm run revisar-publicado -- <tienda> <servidor>` | Revisa el sitio en línea: HTTPS, cabeceras, conexión con el servidor y archivos internos |
| `npm run revisar-seo -- <dirección>` | Revisa el sitio como un buscador, sin JavaScript |
| `npm run revisar-velocidad -- <dirección>` | Mide velocidad y accesibilidad con Lighthouse; falla si una página baja del mínimo |
| `npm test` | Pruebas de lo que corre en Netlify y de la política de seguridad |
| `npm run lint` | Revisa el código |

## Variables

| Variable | Dónde | Para qué |
|---|---|---|
| `VITE_TURNSTILE_SITE_KEY` | Obligatoria en producción | Clave pública de Cloudflare Turnstile |
| `VITE_CLOUDFLARE_ANALYTICS_TOKEN` | Netlify, opcional | Token público de Cloudflare Web Analytics. Solo se carga si la persona acepta la medición |
| `API_ORIGIN` | Netlify | URL del servidor, sin `/api`. No entra en el bundle. El servidor debe estar en línea al compilar |
| `PROXY_SECRET` | Netlify | La misma clave del servidor. Con ella acepta la dirección de quien visita |
| `AVISO_PUBLICAR` | Netlify, opcional | Build hook del sitio, para publicar cuando cambia el catálogo |
| `SITE_URL` | Netlify, opcional | Dirección pública del sitio. Si falta, se usa la principal de Netlify |

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/rutas.jsx` | Mapa de rutas con carga diferida |
| `publicar/` | Lo que genera páginas, mapa y reglas al compilar |
| `netlify/` | Funciones que corren en Netlify: paso de `/api` al servidor y aviso de cambios |
| `src/api/` | Cliente HTTP (renueva la sesión solo) y peticiones |
| `src/context/` | Sesión, carrito y contenidos |
| `src/pages/` | Páginas públicas, de cliente, de administración y de estado |
| `src/components/`, `src/hooks/`, `src/lib/` | Piezas compartidas |

Colores, letras y componentes en `DESIGN.md`. Sesión y errores en `../docs/sesion-y-errores.md`. Buscadores y enlaces compartidos en `../docs/seo.md`. Textos legales, cookies y medición en `../docs/privacidad-y-cookies.md`. Publicación y cabeceras en `../docs/despliegue.md`. Velocidad, accesibilidad y revisión automática en `../docs/rendimiento-y-accesibilidad.md`.
