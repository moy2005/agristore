# Base de datos

MongoDB Atlas, con Mongoose 9. Se usa la base `agristore` en producción y `agristore_dev` en desarrollo y pruebas. La conexión se reutiliza entre invocaciones de Vercel (`src/db/connection.js`).

## Modelo de datos

```mermaid
erDiagram
    USER ||--o{ DISPOSITIVO : "es dueño de"
    USER ||--o{ VENTA : compra
    USER ||--o{ PASSWORD_RESET : solicita
    PRODUCT ||--o{ VENTA : "se vende en"
    CATEGORY ||--o{ PRODUCT : agrupa
    MARCA ||--o{ PRODUCT : fabrica
    PRODUCT ||--o{ REVIEW : "incluye (embebidas)"
    USER ||--o{ REVIEW : escribe
    DISPOSITIVO ||--|| ESTADO_DISPOSITIVO : "último estado (por MAC)"
    DISPOSITIVO ||--o{ LECTURA : "historial (por MAC)"
    DISPOSITIVO ||--o{ HISTORIAL_ACCION : "acciones (por MAC)"
```

| Colección | Modelo | Contenido |
|---|---|---|
| `users` | User | Clientes y administradores. `password`, `secretWord` y `verificationCode` con hash, `select: false`, y nunca salen en las respuestas |
| `passwordresets` | PasswordReset | Enlaces de restablecimiento: hash del token, un solo uso, se borran solos a los 30 min |
| `products` | Product | Catálogo. Las reseñas van embebidas (una por cliente); `rating` es su promedio y lo calcula el servidor |
| `categories`, `marcas` | Category, Marca | Clasificación del catálogo (nombres únicos) |
| `ventas` | Ventas | Compras: cantidad, precio unitario y total calculados por el servidor |
| `dispositivos` | Dispositivo | Invernaderos: MAC única, dueño, hash de la clave del dispositivo y `lastSeenAt` |
| `estadodispositivos` | EstadoDispositivo | Último estado reportado por cada MAC |
| `lecturas` | Lectura | **Time series**: una lectura por minuto como máximo, se borra sola a los 90 días |
| `historialacciones` | HistorialAcciones | Comandos del panel (con usuario) y acciones reportadas por el dispositivo |
| `misions`, `visions`, `politicas`, `faqs`, `ubicacions`, `redessociales` | módulo `empresa` | Contenido institucional |
| `sessions` | connect-mongo | Sesiones del registro con código (temporales) |

## Índices

| Colección | Índice | Para qué |
|---|---|---|
| `users` | `email` único | Inicio de sesión. El correo se guarda en minúsculas |
| `passwordresets` | `tokenHash` único, `user`, `expiresAt` TTL | Validar el enlace y borrarlo al expirar |
| `products` | texto `name` (peso 5) + `description`, en español | `GET /products?q=` |
| `products` | `{ category, price }`, `marca`, `price`, `createdAt` | Filtros y orden del catálogo |
| `categories`, `marcas` | `name` único | Evitar duplicados |
| `ventas` | `{ user, createdAt }`, `product` | Historial de compras de cada cliente |
| `dispositivos` | `macAddress` único, `keyHash` único disperso | Registro y autenticación del ESP32 |
| `estadodispositivos` | `macAddress` único | Último estado |
| `historialacciones` | `{ macAddress, createdAt }` | Historial del panel |
| `lecturas` | `{ mac, ts }` (automático de time series) + TTL de 90 días | Gráficas y estadísticas |

Los índices se declaran en los modelos. `npm run db:check` compara los declarados con los de la base, y `npm run db:check -- --sincronizar` crea los que faltan y borra los que sobran.

## Integridad

- **Compras en transacción.** El stock se descuenta con `$inc` solo si `stock >= cantidad` (en la misma operación), y la venta se inserta en la misma transacción. Dos compras simultáneas no pueden dejar el stock negativo y nunca queda una venta sin descuento, ni al revés. El precio sale de la base, no del cliente.
- **Validación en dos capas.** Zod en cada ruta (cuerpo y parámetros de consulta, con lista blanca de campos) y validadores de Mongoose en los modelos (`min`, `max`, `maxlength`, `trim`, enteros).
- **Un valor repetido en un índice único** responde `409 DUPLICATE`, y un id mal formado `400 INVALID_ID`.

## Listados

`GET /products` y `GET /users` (este último solo para administradores) devuelven un arreglo:

- Con `?page=` o `?limit=` (máximo 100) se paginan, y el total va en la cabecera `X-Total-Count`, junto con `X-Page` y `X-Per-Page`.
- Sin esos parámetros devuelven hasta 500 documentos.

Filtros de `GET /products`:

| Parámetro | Uso |
|---|---|
| `q` | Búsqueda de texto; ordena por relevancia |
| `category`, `marca` | Ids |
| `minPrice`, `maxPrice` | Rango de precio |
| `inStock=true` | Solo con existencias |
| `sort` | `recientes`, `precio_asc`, `precio_desc`, `mejor_valorados` o `nombre` |

## Scripts

Desde `servidor-agristore`, contra la base de `MONGODB_URI`:

| Comando | Qué hace |
|---|---|
| `npm run db:check` | Ping, versión, tamaño frente al límite de 512 MB de Atlas M0, documentos por colección e índices declarados frente a los existentes |
| `npm run db:respaldo [-- --salida <carpeta>]` | Exporta cada colección a `.ndjson` (Extended JSON canónico) con un `manifiesto.json`. Por defecto en `respaldos/`, que está en `.gitignore` |
| `npm run db:restaurar -- --carpeta <respaldo> --confirmar <base> [--reemplazar]` | Restaura un respaldo. `--confirmar` debe coincidir con la base de destino. Sin `--reemplazar` omite las colecciones con datos |
| `npm run crear-admin -- --email …` | Crea el primer administrador |

Atlas M0 no hace respaldos automáticos: conviene ejecutar `db:respaldo` contra producción antes de cada despliegue con cambios de datos y guardarlo fuera del repositorio. El respaldo contiene correos y hashes de contraseñas.

## Retención

| Dato | Retención |
|---|---|
| Lecturas de sensores | 90 días (TTL) |
| Enlaces de restablecimiento | 30 minutos (TTL) |
| Sesiones del registro | según connect-mongo |
| Resto | Indefinida |
