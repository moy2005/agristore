# Base de datos

MongoDB Atlas, con Mongoose 9. Se usa la base `agristore` en producción y `agristore_dev` en desarrollo y pruebas. La conexión se reutiliza entre invocaciones de Vercel (`src/db/connection.js`).

## Modelo de datos

```mermaid
erDiagram
    USER ||--o{ DISPOSITIVO : "es dueño de"
    USER ||--o{ PEDIDO : "hace"
    USER ||--o{ PASSWORD_RESET : solicita
    PRODUCT ||--o{ PEDIDO : "copiado en items"
    CATEGORY ||--o{ PRODUCT : agrupa
    PRODUCT ||--o{ REVIEW : "incluye (embebidas)"
    USER ||--o{ REVIEW : escribe
    DISPOSITIVO ||--|| ESTADO_DISPOSITIVO : "último estado (por MAC)"
    DISPOSITIVO ||--o{ LECTURA : "historial (por MAC)"
    DISPOSITIVO ||--o{ HISTORIAL_ACCION : "acciones (por MAC)"
```

| Colección | Modelo | Contenido |
|---|---|---|
| `users` | User | Clientes y administradores. `password` y `verificationCode` con hash, `select: false`, y nunca salen en las respuestas |
| `passwordresets` | PasswordReset | Enlaces de restablecimiento: hash del token, un solo uso, se borran solos a los 30 min |
| `products` | Product | Catálogo. Las reseñas van embebidas (una por cliente); `rating` es su promedio y lo calcula el servidor |
| `categories` | Category | Clasificación del catálogo: nombre único, imagen, orden y si aparece en el inicio |
| `pedidos` | Pedido | Pedidos del carrito: copia de cada producto (nombre, precio, cantidad), dirección de envío, totales, estado e historial de cambios. Pago simulado: no se guarda ningún dato de tarjeta |
| `mensajes` | Mensaje | Formulario de contacto. Se borran solos al año |
| `dispositivos` | Dispositivo | Invernaderos: MAC única, dueño, hash de la clave del dispositivo y `lastSeenAt` |
| `estadodispositivos` | EstadoDispositivo | Último estado reportado por cada MAC |
| `lecturas` | Lectura | **Time series**: una lectura por minuto como máximo, se borra sola a los 90 días |
| `historialacciones` | HistorialAcciones | Comandos del panel (con usuario) y acciones reportadas por el dispositivo |
| `misions`, `visions`, `politicas`, `faqs`, `ubicacions`, `redessociales` | módulo `empresa` | Textos de la tienda, con orden y `estado` (al público solo le llega lo activo). Las preguntas se agrupan por `tema`; las políticas llevan una versión corta (`resumen`); la ubicación guarda dirección, horario, teléfono y coordenadas |
| `datoslegales` | DatosLegales | Persona o empresa responsable: nombre, domicilio, correo y teléfono. Se publican en las páginas legales |
| `conteos` | Conteo | Cuántas veces al día se abre un producto, se agrega al carrito, se confirma un pedido o se crea una cuenta. Sin datos de quién fue |
| `sesiones` | Sesion | Una por token de renovación: solo el hash, la familia (dispositivo), si ya se usó o se revocó, IP y navegador |

## Índices

| Colección | Índice | Para qué |
|---|---|---|
| `users` | `email` único | Inicio de sesión. El correo se guarda en minúsculas |
| `passwordresets` | `tokenHash` único, `user`, `expiresAt` TTL | Validar el enlace y borrarlo al expirar |
| `sesiones` | `tokenHash` único, `user`, `familia`, `expiresAt` TTL | Renovar, revocar y borrar al expirar |
| `products` | texto `name` (peso 5) + `description`, en español | `GET /products?q=` |
| `products` | `{ category, price }`, `price`, `createdAt`, `stock` | Filtros y orden del catálogo, y productos por agotarse |
| `pedidos` | `numero` único, `{ user, createdAt }`, `{ estado, createdAt }`, `createdAt`, `items.product` | Mis pedidos, panel por estado y reportes por periodo |
| `mensajes` | `createdAt` (orden) y TTL de 1 año | Bandeja de contacto |
| `conteos` | `{ dia, evento }` único | Un solo renglón por día y evento |
| `categories` | `name` único | Evitar duplicados |
| `dispositivos` | `macAddress` único, `keyHash` único disperso | Registro y autenticación del ESP32 |
| `estadodispositivos` | `macAddress` único | Último estado |
| `historialacciones` | `{ macAddress, createdAt }` | Historial del panel |
| `lecturas` | `{ mac, ts }` (automático de time series) + TTL de 90 días | Gráficas y estadísticas |

Los índices se declaran en los modelos. `npm run db:check` compara los declarados con los de la base, y `npm run db:check -- --sincronizar` crea los que faltan y borra los que sobran.

## Integridad

- **Pedidos en transacción.** Cada producto del carrito descuenta su stock con `$inc` solo si `stock >= cantidad` (en la misma operación), y el pedido se inserta en la misma transacción. Si un producto no alcanza, no se descuenta nada. Dos pedidos simultáneos no pueden dejar el stock negativo. Precios, subtotal y envío salen de la base, no del cliente.
- **Cancelación sin doble devolución.** Cambiar de estado exige el estado anterior en la misma operación (`{ _id, estado: 'pagado' }`); dos cancelaciones simultáneas devuelven el stock una sola vez.
- **Validación en dos capas.** Zod en cada ruta (cuerpo y parámetros de consulta, con lista blanca de campos) y validadores de Mongoose en los modelos (`min`, `max`, `maxlength`, `trim`, enteros).
- **Un valor repetido en un índice único** responde `409 DUPLICATE`, y un id mal formado `400 INVALID_ID`.

- **Categorías.** Una categoría con productos no se elimina sin decir a cuál pasan (`DELETE /categories/:id?moverA=<id>`; si falta, `409 CATEGORY_HAS_PRODUCTS`). El inicio muestra 8 como máximo (`409 HOME_FULL`) y solo las que tienen productos.
- **Cuentas eliminadas.** Se cierran sus sesiones y sus equipos quedan sin dueño; los pedidos se conservan. Al registrar de nuevo un equipo sin dueño se borran sus datos anteriores.

## Fotos

Las fotos de productos y categorías viven en Cloudinary; en la base solo está su dirección. Se guardan en `agristore/productos` y `agristore/categorias`: Cloudinary crea las carpetas con la primera foto de cada una.

1. El navegador recorta la foto, la reduce a 1600 px como máximo y la convierte a WebP. Así también se pierden sus datos ocultos, como el lugar donde se tomó.
2. Pide un permiso con `POST /images/permission` (solo administradores, `carpeta`: `productos` o `categorias`).
3. La sube directo a Cloudinary con esa firma, que vence sola. La clave secreta nunca sale del servidor.

Usa `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`. Sin ellas responde `503 IMAGES_NOT_CONFIGURED` y el resto del panel funciona igual.

## Listados

`GET /products`, `GET /users`, `GET /orders`, `GET /orders/mine` y `GET /contact` devuelven un arreglo:

- Con `?page=` o `?limit=` (máximo 100) se paginan, y el total va en la cabecera `X-Total-Count`, junto con `X-Page` y `X-Per-Page`.
- Sin esos parámetros devuelven hasta 500 documentos.

Filtros de `GET /products`:

| Parámetro | Uso |
|---|---|
| `q` | Búsqueda de texto; ordena por relevancia |
| `category` | Id |
| `minPrice`, `maxPrice` | Rango de precio |
| `inStock=true` | Solo con existencias |
| `lowStock=true` | Por agotarse: 5 o menos |
| `sort` | `recientes`, `precio_asc`, `precio_desc`, `mejor_valorados`, `nombre` o `existencias` |

## Scripts

Desde `servidor-agristore`, contra la base de `MONGODB_URI`:

| Comando | Qué hace |
|---|---|
| `npm run db:check` | Ping, versión, tamaño frente al límite de 512 MB de Atlas M0, documentos por colección e índices declarados frente a los existentes |
| `npm run db:respaldo [-- --salida <carpeta>]` | Exporta cada colección a `.ndjson` (Extended JSON canónico) con un `manifiesto.json`. Por defecto en `respaldos/`, que está en `.gitignore` |
| `npm run db:restaurar -- --carpeta <respaldo> --confirmar <base> [--reemplazar]` | Restaura un respaldo. `--confirmar` debe coincidir con la base de destino. Sin `--reemplazar` omite las colecciones con datos |
| `npm run crear-admin -- --email …` | Crea el primer administrador |
| `npm run seed` | Carga el catálogo inicial: 12 categorías y 63 productos, todos de marca AgriStore, con ficha técnica e imagen propia. Busca por nombre: actualiza descripción, precio, ficha e imágenes, conserva stock y reseñas, y nunca borra. Requiere un administrador |

Atlas M0 no hace respaldos automáticos: conviene ejecutar `db:respaldo` contra producción antes de cada despliegue con cambios de datos y guardarlo fuera del repositorio. El respaldo contiene correos y hashes de contraseñas.

## Retención

| Dato | Retención |
|---|---|
| Lecturas de sensores | 90 días (TTL) |
| Enlaces de restablecimiento | 30 minutos (TTL) |
| Mensajes de contacto | 1 año (TTL) |
| Pedidos | Indefinida (registro de ventas) |
| Sesiones | 7 días sin renovarse (TTL) |
| Conteos de visitas | Indefinida (no son datos personales) |
| Resto | Indefinida |
