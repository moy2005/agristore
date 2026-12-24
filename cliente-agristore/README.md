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
| `npm run build` | Compila en `dist/` y genera `_redirects` para Netlify |
| `npm run lint` | Revisa el código |

## Variables

| Variable | Dónde | Para qué |
|---|---|---|
| `VITE_TURNSTILE_SITE_KEY` | Obligatoria en producción | Clave pública de Cloudflare Turnstile |
| `API_ORIGIN` | Netlify | URL del servidor, sin `/api`. No entra en el bundle |

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/rutas.jsx` | Mapa de rutas con carga diferida |
| `src/api/` | Cliente HTTP (renueva la sesión solo) y peticiones |
| `src/context/` | Sesión, carrito y contenidos |
| `src/pages/` | Páginas públicas, de cliente, de administración y de estado |
| `src/components/`, `src/hooks/`, `src/lib/` | Piezas compartidas |

Colores, letras y componentes en `DESIGN.md`. Sesión y errores en `../docs/sesion-y-errores.md`.
