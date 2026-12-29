# Privacidad, cookies y medición

## Textos legales

| Página | Archivo | Qué cubre |
|---|---|---|
| `/terminos` | `src/pages/legal/TerminosPage.jsx` | Precios, pedidos, envíos, cancelaciones, devoluciones, control del invernadero y quejas |
| `/privacidad` | `src/pages/legal/PrivacidadPage.jsx` | Aviso de privacidad integral: datos, finalidades, encargados, plazos y derechos ARCO |
| `/cookies` | `src/pages/legal/CookiesPage.jsx` | Cookies necesarias, medición y cómo cambiar la elección |

El aviso simplificado, «Cómo cuidamos tus datos», aparece donde se piden datos: Crear cuenta, Pagar y Contacto (`components/legal/AvisoDatos.jsx`).

Las políticas de Envíos y Cancelaciones siguen siendo editables en Contenido > Políticas. Estas tres páginas son fijas porque lo que dicen depende de lo que hace el código.

### Quién es responsable

Nombre, domicilio, correo y teléfono se escriben en **Contenido > Datos legales** y se publican en las páginas legales. Mientras faltan, las páginas remiten a Contacto. **Hay que llenarlos antes de vender:** la ley pide informar quién es el responsable y su domicilio.

### Cambiar un texto

1. Edita la página.
2. Pon la fecha del cambio en `VERSIONES`, en `src/lib/legal.js`. Sale en la página y se guarda con cada cuenta nueva.
3. Si cambia un plazo (sesión, mensajes, lecturas), cámbialo en el servidor y en `src/lib/legal.js`. `tests/legal.test.js` falla si no coinciden.

### Aceptación

La casilla de Crear cuenta empieza vacía y es obligatoria, también en el servidor. En la cuenta queda `terminos: { version, fecha }`. Al pagar se avisa junto al botón que confirmar es aceptar los términos.

### Base legal

| Tema | Fuente |
|---|---|
| Contenido del aviso, derechos ARCO y plazos | Ley Federal de Protección de Datos Personales en Posesión de los Particulares, artículos 15, 16, 28, 31, 34 y 40 |
| Datos del proveedor, total a pagar, devoluciones y garantías | Ley Federal de Protección al Consumidor, artículos 7 bis, 56, 76 bis, 77, 82 y 92 |

Las devoluciones ofrecen lo que marca la ley, sin prometer más. Conviene que un abogado revise los textos antes de publicar.

## Aviso de cookies

Aceptar, Rechazar y Configurar tienen el mismo tamaño y estilo. Sin respuesta no se mide nada. La elección se guarda un año en el navegador (`agristore.cookies`) y se cambia con «Configurar cookies», al final de cada página. No aparece en administración.

Si se empieza a medir algo más, hay que subir `VERSION` en `src/lib/cookies.js` para volver a preguntar.

## Qué se mide

| Herramienta | Qué da | Dónde se ve |
|---|---|---|
| Contador propio (`POST /api/eventos`) | Productos abiertos, agregados al carrito, pedidos y cuentas por día | Reportes > Visitas |
| Cloudflare Web Analytics (opcional) | Páginas vistas, país, tipo de equipo y velocidad | Panel de Cloudflare |

- El contador recibe solo el nombre del evento, sin cookies, y suma uno al total del día. Quien administra no cuenta.
- El API solo ve que alguien pidió sumar, así que el total sirve para comparar, no como cifra contable. Para ventas reales está Reportes > Ventas.
- Cloudflare no usa cookies, pero envía la dirección de la página. Por eso no se carga en `/reset-password/…`, donde la dirección lleva la clave.
- Al retirar el permiso la página se recarga para quitar el código de Cloudflare.

### Activar Cloudflare Web Analytics

Cuando el sitio ya tenga su dirección pública:

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) y abre **Web Analytics**.
2. Pulsa **Add a site**, escribe la dirección del sitio sin `https://` y pulsa **Done**.
3. En **Manage site**, copia el valor de `token` que aparece en el fragmento.
4. En Netlify, agrega `VITE_CLOUDFLARE_ANALYTICS_TOKEN` con ese valor y publica de nuevo.
5. Abre el sitio, acepta la medición y visita dos páginas. Los datos aparecen en el panel en unos minutos.
