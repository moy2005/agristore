# Rendimiento y accesibilidad

## Revisión automática

`.github/workflows/revision.yml` corre en cada *pull request* y en cada cambio a `main`. No usa secretos: la base, las claves y el administrador son de prueba y desaparecen al terminar.

| Trabajo | Qué revisa |
|---|---|
| Servidor | Pruebas completas con MongoDB en réplica y vulnerabilidades conocidas en las dependencias |
| Tienda | Estilo del código, vulnerabilidades, compilación con el catálogo inicial, buscadores y enlaces, velocidad y accesibilidad |

Mínimos por página, medidos con Lighthouse como un celular de gama media con red lenta:

| Rendimiento | Accesibilidad | Buenas prácticas | Buscadores |
|---|---|---|---|
| 90 | 95 | 95 | 100 |

Se miden Inicio, Catálogo, una categoría, un producto, Tu invernadero y Contacto. Para hacerlo en una computadora con Chrome:

```bash
npm run build && npm run preview
npm run revisar-velocidad -- http://localhost:4173
```

La velocidad varía entre mediciones: si una página no llega, se mide tres veces y cuenta la de en medio.

La medición usa `--disable-gpu`. Sin tarjeta gráfica, Chrome la imita con el procesador y esa espera se sumaría a la página, algo que no ocurre en un celular. A cambio, Inicio se mide con su imagen fija y no con la escena animada, así que los cambios en la escena hay que probarlos en un equipo real.

## Decisiones

- **Invernadero en otro hilo.** Cada cuadro cuesta decenas de milisegundos en un celular. `src/lib/invernadero/taller.js` lo dibuja en un *worker* y `pintor.js` lo coloca en la página, así los controles y el desplazamiento no se detienen. Sin `OffscreenCanvas` se dibuja en la página. Solo empieza cerca de la pantalla y, si el equipo va lento, baja la resolución.
- **Escena de Inicio.** Los programas de WebGL se compilan sin bloquear y las imágenes se decodifican aparte. Sin aceleración gráfica se queda la imagen fija.
- **Imágenes.** AVIF y WebP con tamaño según la pantalla. Las primeras cuatro del catálogo se piden de inmediato y las demás al acercarse.
- **Caché** (`cliente-agristore/public/_headers`). `assets/` y `fuentes/` cambian de nombre con su contenido y se guardan un año; `img/`, un día, y se renueva en segundo plano.
- **Cloudflare Turnstile.** La conexión se adelanta solo en las páginas con formulario protegido; las demás no contactan a terceros.
- **Visitantes sin cuenta.** La cookie `sesion` evita preguntar al servidor por una sesión que no existe (ver `sesion-y-errores.md`).

## Accesibilidad

Referencia: WCAG 2.2 nivel AA. Al cambiar una pantalla se revisa:

- Contraste, nombres y etiquetas con axe, a 360, 768 y 1440 px.
- Recorrido con Tab: siempre se ve dónde está el foco. En tarjetas y renglones, el marco rodea el elemento completo.
- Controles de al menos 44 px en celular.
- Con «reducir movimiento» en el sistema, o «Pausar animaciones» en el pie, las escenas muestran su estado final.
- `alt` descriptivo en productos y vacío en las imágenes decorativas.
