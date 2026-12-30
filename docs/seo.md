# Buscadores y enlaces compartidos

Cada página pública se escribe como HTML al publicar, con su título, su contenido y sus datos. Los buscadores y las aplicaciones de mensajes la leen sin ejecutar JavaScript, y quien visita la tienda ve el contenido antes de que cargue la aplicación.

## Cómo se genera

`npm run build` compila la aplicación y después `publicar/plugin.js`:

1. Lee productos y categorías del servidor (`API_ORIGIN`).
2. Dibuja cada página pública con los mismos componentes del sitio y la guarda: `nosotros.html`, `catalog/semillas.html`, `products/….html`.
3. Escribe `sitemap.xml`, `robots.txt`, `_redirects`, las cabeceras de seguridad y `catalogo.txt`, la huella que sirve para saber si hay cambios que publicar (`despliegue.md`).

En el navegador, `src/main.jsx` activa ese HTML sin volver a dibujarlo. Los datos guardados tienen la hora en que se generaron: si pasó más de un minuto, precios y existencias se vuelven a pedir al abrir la página.

| Situación | Qué pasa |
|---|---|
| El servidor no responde al publicar | La publicación falla y Netlify conserva la versión anterior |
| Falta `API_ORIGIN` | Se genera el sitio sin contenido en las páginas y con un aviso |
| Falta `SITE_URL` | No hay `sitemap.xml` ni direcciones principales. En Netlify se toma la del sitio |
| Se agrega un producto después de publicar | Su página funciona desde ese momento. Entra en el mapa del sitio y tiene vista previa propia a partir de la siguiente publicación |

## Archivos que responden

| Dirección | Archivo | Estado |
|---|---|---|
| Página pública | La suya | 200 |
| Producto o categoría sin HTML todavía | `app.html` | 200 |
| Acceso, carrito, cuenta y administración | `privada.html`, con `noindex` | 200 |
| `/about`, `/mapa` | Redirigen a `/nosotros` y `/location` | 301 |
| Cualquier otra | `404.html`, con `noindex` | 404 |

`npm run preview` responde igual que Netlify.

## Agregar una página

La ruta se declara en `src/rutas.jsx` con su título:

- `publica(titulo, descripcion)`: se genera como HTML y entra en el mapa del sitio.
- `privada(titulo)`: no se ofrece a los buscadores.

Si el título depende de los datos, la página lo completa con `<Cabeza>`. Un componente que se use en páginas públicas no puede leer `window` o `localStorage` mientras se dibuja, solo en efectos.

## Direcciones

- Categoría: `/catalog/semillas`, a partir de su nombre. Si el nombre cambia, la dirección anterior lleva al catálogo.
- Producto: `/products/semilla-de-tomate-saladette-<id>`. Manda el id, así que un enlace viejo sigue funcionando aunque cambie el nombre.
- `/catalog?category=<id>` y `/products/<id>`, de versiones anteriores, siguen funcionando.
- Las búsquedas y los filtros llevan `noindex`, para no ofrecer la misma lista muchas veces.

## Datos estructurados

`src/lib/datosEstructurados.js` describe en JSON-LD solo lo que se ve en la página:

| Página | Tipos |
|---|---|
| Inicio | `Organization`, `WebSite` |
| Producto | `Product`, `Offer`, `BreadcrumbList` y, si tiene reseñas, `AggregateRating` y `Review` |
| Categoría | `BreadcrumbList` |
| Preguntas frecuentes | `FAQPage` |
| Ubicación | `Store`, solo si hay un domicilio guardado en Contenido |

## Imágenes al compartir

- General: `public/img/compartir/agristore.jpg`, de 1200×630.
- Productos y categorías: su foto en JPG de 600×600, en `public/img/<carpeta>/compartir/`. Las que se suben desde el panel las prepara Cloudinary.

## `robots.txt` y el API

`/admin`, `/cuenta` y `/api/` están cerrados, salvo las lecturas públicas (productos, categorías y textos): los buscadores las necesitan para dibujar una página que aún no tiene HTML. El servidor responde todo `/api` con `X-Robots-Tag: noindex`, así que esos datos no aparecen como resultados.

## Comprobar

```bash
npm run preview
npm run revisar-seo -- http://localhost:4173
```

Recorre el mapa sin ejecutar JavaScript y falla si una página no responde, repite título o descripción, no tiene un solo `<h1>`, quedó a medio cargar, trae datos mal escritos o tiene un enlace interno roto. También sirve con la dirección publicada.
