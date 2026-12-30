# Sesión y errores del API

## Un solo origen

El navegador siempre llama a `/api` en el mismo dominio del sitio:

- **Desarrollo:** Vite reenvía `/api` a `http://localhost:4000` (`vite.config.js`).
- **Producción:** Netlify pasa `/api/*` al servidor de `API_ORIGIN` con `cliente-agristore/netlify/edge-functions/api.js` (`despliegue.md`).

Así las cookies de sesión son de primera parte y los navegadores no las bloquean.

## Cookies

| Cookie | Contenido | Duración | Se envía a |
|---|---|---|---|
| `access` | JWT firmado con `TOKEN_SECRET` (id y rol) | 15 minutos | `/api` |
| `refresh` | Valor aleatorio; en la base solo se guarda su hash SHA-256 | 7 días | `/api/session` |
| `sesion` | Solo un `1`: avisa que hay una sesión | 7 días | Todo el sitio |

Todas son `SameSite=Lax` y, en producción, `Secure`. `access` y `refresh` son `HttpOnly`: JavaScript no puede leerlas y ninguna respuesta incluye el token en el cuerpo.

`sesion` sí se puede leer, para que la tienda no pregunte por la sesión de quien no ha entrado. No da acceso a nada: sin `access` o `refresh` el servidor responde 401. Si al comprobar la sesión falla la red o el servidor, el cliente insiste dos veces antes de pedir que se entre de nuevo.

## Ciclo de vida

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as API
    N->>A: POST /login
    A-->>N: cookies access, refresh y sesion
    N->>A: GET /orders/mine (access vencido)
    A-->>N: 401 TOKEN_EXPIRED
    N->>A: POST /session/refresh
    A-->>N: 204 con cookies nuevas
    N->>A: GET /orders/mine (reintento)
    A-->>N: 200
```

- **Rotación:** cada token de renovación sirve una vez y se cambia por otro de la misma familia.
- **Reuso:** si un token ya usado vuelve a llegar, se revoca toda la familia. Hay 30 segundos de gracia para dos pestañas que renuevan a la vez; en ese caso solo se emite un acceso nuevo.
- **Cierre:** `POST /session/logout` revoca la sesión y borra las cookies.
- **Revocación:** cambiar la contraseña o el rol cierra las demás sesiones del usuario; restablecer la contraseña las cierra todas; eliminar la cuenta las borra.
- Un acceso ya emitido sigue siendo válido hasta que vence (15 minutos como máximo).

## Formato de los errores

Toda respuesta con estado 400 o mayor tiene esta forma:

```json
{ "message": "Texto para mostrar", "code": "CODIGO_ESTABLE" }
```

Las validaciones agregan `errors`, una lista con un mensaje por problema. Un pedido sin existencias agrega `product` y `disponible`. Nunca se envían trazas ni detalles internos.

| Código | Estado | Cuándo |
|---|---|---|
| `VALIDATION_ERROR`, `INVALID_QUERY`, `INVALID_ID`, `INVALID_JSON` | 400 | Datos no válidos |
| `INVALID_CREDENTIALS` | 401 | Correo o contraseña incorrectos (mismo mensaje en ambos casos) |
| `NO_TOKEN`, `TOKEN_EXPIRED`, `INVALID_TOKEN` | 401 | Falta el acceso o no sirve: el cliente renueva y reintenta |
| `NO_SESSION`, `SESSION_EXPIRED` | 401 | No se puede renovar: hay que iniciar sesión |
| `FORBIDDEN` | 403 | El rol no lo permite |
| `NOT_FOUND`, `USER_NOT_FOUND`, `PRODUCT_NOT_FOUND` | 404 | No existe |
| `EMAIL_IN_USE`, `DUPLICATE`, `OUT_OF_STOCK` | 409 | Conflicto con datos existentes |
| `RATE_LIMITED` | 429 | Demasiados intentos |

## Rutas del sitio

| Prefijo | Quién entra |
|---|---|
| `/`, `/catalog`, `/cart`, … | Cualquiera |
| `/checkout`, `/cuenta/*` | Clientes con sesión |
| `/admin/*` | Administradores |

El mapa completo está en `cliente-agristore/src/rutas.jsx`.
