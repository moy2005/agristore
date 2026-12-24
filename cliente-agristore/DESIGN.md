---
name: AgriStore
description: Tienda de insumos agrícolas y control de invernaderos, en verdes frescos y con producto a la vista.
colors:
  bosque: "#0f3d2a"
  accion: "#1c7c3f"
  accion-oscuro: "#16652f"
  hoja: "#5fb52e"
  lima: "#c9ec7a"
  tinta: "#12291d"
  gris: "#46594e"
  campo: "#6f9280"
  linea: "#cfdfd3"
  rocio: "#e3efe6"
  niebla: "#f3f7f1"
  blanco: "#ffffff"
  hierba: "#245a3b"
  claro: "#dcebdf"
  peligro: "#a8321f"
  peligro-oscuro: "#8a2513"
  peligro-claro: "#fbe9e4"
  aviso: "#8a4a12"
typography:
  display:
    fontFamily: "Gabarito, system-ui, sans-serif"
    fontSize: "clamp(35px, 3.62vw, 52px)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.018em"
  title:
    fontFamily: "Gabarito, system-ui, sans-serif"
    fontSize: "19.5px"
    fontWeight: 700
    lineHeight: 1.18
  price:
    fontFamily: "Gabarito, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    fontFeature: "tnum"
  button:
    fontFamily: "Gabarito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 650
rounded:
  tag: "8px"
  inner: "10px"
  sm: "12px"
  field: "14px"
  md: "16px"
  photo: "18px"
  photo-lg: "20px"
  card: "22px"
  lg: "24px"
  xl: "28px"
spacing:
  margen: "clamp(20px, 4.45vw, 64px)"
  seccion: "clamp(72px, 7.8vw, 112px)"
components:
  button-primary:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.blanco}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 30px"
    height: "60px"
  button-primary-hover:
    backgroundColor: "{colors.accion-oscuro}"
  button-outline:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.accion}"
    rounded: "{rounded.sm}"
    padding: "0 15px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.accion}"
    textColor: "{colors.blanco}"
  button-danger:
    backgroundColor: "{colors.peligro}"
    textColor: "{colors.blanco}"
  field:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.field}"
    padding: "0 17px"
    height: "56px"
  summary:
    backgroundColor: "{colors.niebla}"
    rounded: "{rounded.lg}"
    padding: "28px 30px 30px"
  toast:
    backgroundColor: "{colors.bosque}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.md}"
---

# Design System: AgriStore

Los valores viven en [`src/estilos/base.css`](src/estilos/base.css). Si uno cambia allá, se actualiza aquí en el mismo commit.

## Overview

**Creative North Star: "El vivero por la mañana"**

Luz fresca, verdes limpios y la planta en primer plano. AgriStore se ve como un vivero bien ordenado: fondos claros, producto grande y texto que se lee a pleno sol. El verde oscuro sostiene el menú, el pie y la administración; el verde de acción solo aparece donde se puede tocar.

Las páginas públicas venden con fotografía y movimiento suave. Las de trabajo (cuenta, panel del invernadero y administración) usan las mismas piezas con más densidad y sin escenas decorativas.

**Key Characteristics:**

- Verdes frescos sobre blanco; sin azul ni amarillo.
- Fotografía propia de cada producto, con el mismo fondo verde grisáceo y luz difusa.
- Títulos redondos y con peso; texto neutro y grande (18 px).
- Una sola acción principal por página.
- Movimiento de brisa: lento, continuo y siempre con opción de pausa.

## Colors

Una familia de verdes, del bosque a la niebla. El rojo y el café existen solo para avisar.

### Primary

- **Verde acción** (`--accion`): botones principales, enlaces, foco e interruptores encendidos.
- **Verde acción oscuro** (`--accion-oscuro`): el botón principal al pasar el cursor.
- **Bosque** (`--bosque`): títulos sobre claro; fondo del pie, del menú de administración, de los avisos y de lo seleccionado.

### Secondary

- **Lima** (`--lima`): acento sobre bosque (enlaces, foco, contador del carrito) y fondo del bloque que pide atención en el inicio del administrador.
- **Hoja** (`--hoja`): la hoja clara del logotipo y las gráficas. Nunca en texto: sobre blanco solo llega a 2.6:1.

### Neutral

- **Tinta** (`--tinta`): texto principal, 15.4:1 sobre blanco.
- **Gris** (`--gris`): texto secundario, 7.5:1 sobre blanco y 6.3:1 sobre rocío.
- **Campo** (`--campo`): borde de campos y controles, 3.4:1 sobre blanco.
- **Línea** (`--linea`): divisiones entre renglones. No delimita controles.
- **Rocío** (`--rocio`) y **Niebla** (`--niebla`): fondos de foto, de resumen y de sección.
- **Hierba** (`--hierba`): texto pequeño sobre rocío, donde el verde acción no alcanza.
- **Claro** (`--claro`): texto secundario sobre bosque.

### Estado

- **Peligro** (`--peligro`): errores, cancelar, eliminar y equipo sin conexión. `--peligro-claro` es su fondo y `--peligro-oscuro`, el texto encima.
- **Aviso** (`--aviso`): pocas existencias y pendientes. Siempre con palabras, nunca solo el color.

### Named Rules

**La regla del verde que se toca.** `--accion` en un fondo significa que se puede pulsar o que ya está activo. No se usa para decorar.

**La regla del contraste.** Texto 4.5:1 o más; texto grande y bordes de controles, 3:1 o más. Verde acción sobre rocío da 4.4:1: ahí el texto va en bosque o hierba.

## Typography

**Display Font:** Gabarito (respaldo: Arial ajustada, para que nada salte al cargar)
**Body Font:** Figtree (mismo respaldo)

**Character:** Gabarito es redonda y firme, como el brote del logotipo. Figtree se hace a un lado para que se lean precios, fichas y formularios.

### Hierarchy

- **Portada** (700, hasta 62 px en páginas interiores y 100 px en el inicio, interlineado cercano a 1.04): una frase, solo en la primera pantalla.
- **Título** (`.titulo`: 700, `clamp(35px, 3.62vw, 52px)`, 1.06): el `h1` de cada página y los `h2` de sección.
- **Subtítulo** (700, 20–34 px): bloques dentro de una página.
- **Nombre de producto** (700, 19.5 px, 1.18): tarjetas y renglones.
- **Precio** (`.precio`: Gabarito 700 con cifras tabulares): los números se alinean en columna.
- **Texto** (400, 18 px, 1.5; 17 px en celular): párrafos de 25 a 35 em de ancho.
- **Etiqueta** (650, 17 px): sobre cada campo. La ayuda va debajo, en gris y a 16 px.

### Named Rules

**La regla de la frase normal.** Mayúscula solo al inicio. Sin versalitas, sin letras separadas y sin letreros pequeños encima de los títulos.

**La regla de la medida unida.** «80 cm» o «1.5 m» no se parten entre dos renglones (`juntarMedida` en `lib/formato.js`).

## Layout

- El margen lateral es `--margen` y la separación entre secciones, `--seccion`. Ambos crecen con la ventana.
- Los fondos de sección llegan a los bordes; el contenido respeta el margen.
- Catálogo: cuatro columnas en escritorio, tres en tableta y dos en celular. Los filtros pasan a un panel.
- Páginas con resumen (carrito, pago, pedido): contenido a la izquierda y resumen a la derecha; en celular el resumen va al final.
- Administración: menú fijo a la izquierda desde 1100 px; en pantallas menores, barra superior con menú desplegable. Las tablas se vuelven renglones apilados.

Cortes principales: 1100, 1000, 860, 760 y 700 px. Antes de agregar uno se prueba con `clamp()`, `minmax()` o ajuste natural.

En celular el botón principal ocupa todo el ancho y mide 54 px. Todo lo que se toca mide al menos 44 px; si el texto es menor, crece el área y no la letra.

## Elevation & Depth

Casi todo es plano: la profundidad sale de los tonos (blanco, niebla, rocío, bosque). La sombra se reserva para lo que de verdad está encima.

### Shadow Vocabulary

- **Suelta** (`--sombra`: `0 18px 40px -24px rgb(15 61 42 / 50%)`): tarjetas sobre una foto o una escena.
- **Encima** (`0 24px 50px -18px rgb(6 24 15 / 55%)`): menús, listas y diálogos.
- **Elegida** (`0 1px 4px rgb(15 61 42 / 20%)`): la opción activa de un segmento o una pestaña.

### Named Rules

**La regla de la sombra verde.** Las sombras son verde oscuro, nunca negro ni gris.

## Shapes

Esquinas suaves que crecen con la pieza: 8 px en etiquetas, 10 px en opciones dentro de otra pieza, 12 px en botones pequeños, 14 px en campos, 16 px en botones principales y avisos, 18 y 20 px en fotos, 22 y 24 px en bloques y 28 px en fotos grandes. Una pieza dentro de otra lleva siempre un radio menor.

La hoja es la forma propia: el borde curvo de las escenas de acceso y de Nosotros. Se usa una vez por página.

## Components

### Buttons

- **Principal** (`.boton`): verde acción, texto blanco, 60 px de alto. Uno por página.
- **Contorno** (`.boton-contorno`): acciones repetidas o secundarias, como «Agregar» en una tarjeta. `--grande` mide 54 px.
- **Peligro** (`--peligro`): para confirmar algo que no se deshace.
- **Enlace** (`.enlace`): la acción de menor peso, con subrayado visible.
- **Estados:** al pasar el cursor se oscurece o se rellena; al pulsar se encoge a 97.5 %; el foco es un contorno de 3 px (lima sobre fondo oscuro).

El texto dice qué pasa: «Guardar cambios», «Marcar como enviado». Sin flechas ni iconos de adorno.

### Inputs / Fields

`CampoTexto` reúne etiqueta, campo, ayuda y error. Borde de 1.5 px en `--campo`; al enfocar pasa a verde con halo de 3 px; con error pasa a rojo y el mensaje aparece debajo. La etiqueta siempre es visible: el texto de ejemplo no la sustituye.

### Product card

Foto cuadrada, nombre, precio y «Agregar». Toda la tarjeta lleva al producto. Las existencias solo se mencionan si quedan 5 o menos, y con palabras.

### Photos

`Foto` (`components/ui/Foto.jsx`) elige el tamaño según la pantalla. Toda foto de producto o categoría pasa por ahí, con su `sizes` si cambia de ancho.

Una foto nueva del catálogo inicial va en `public/img/productos` a 900 × 900 px en WebP, con copias del mismo nombre en `320/` y `640/`. Las que se suben desde la administración las ajusta Cloudinary.

### Living scenes

`FotoViva`, `EscenaAcceso` y `Portada` mueven una fotografía con WebGL: las hojas se mecen y la bruma pasa. Se detienen fuera de pantalla, con «Pausar animaciones» o si el sistema pide menos movimiento. Sin WebGL queda la misma foto, quieta. Una por página, y solo en páginas públicas.

### Greenhouse panel

La ilustración refleja lo que reporta el equipo: ventana, riego y ventiladores. Sin conexión pierde el color. Un cambio se da por hecho hasta que el equipo lo confirma.

### Charts

Se leen de frente, con ejes normales; el volumen está en la cinta y el piso, y no cambia la lectura. Hasta tres series, cada una con color fijo y su nombre junto a la línea. Cada gráfica tiene su tabla.

### Navigation

Fondo blanco y página actual subrayada; sobre la portada, transparente. En celular los iconos van sin fondo ni borde. El contador del carrito aparece solo si hay productos.

### Notices

Los avisos flotantes duran unos segundos y dicen qué pasó. Los errores de un formulario se quedan junto a su campo. Lo que no se deshace se confirma en un diálogo.

### Motion

Curva única `--salida` (`cubic-bezier(0.16, 1, 0.3, 1)`): 0.18–0.25 s en controles y hasta 0.7 s en entradas. Sin rebotes. Con `prefers-reduced-motion` todo cambia al instante.

## Do's and Don'ts

### Do:

- **Do** usar las variables de `base.css`; un color nuevo se agrega ahí y se mide su contraste.
- **Do** dejar un camino corto al catálogo en cada página pública.
- **Do** escribir de tú, claro y directo, con el dato concreto: «Quedan 3», «Hasta el 15 de enero».
- **Do** diseñar los cuatro momentos de cada vista: cargando, vacía, con error y con datos.
- **Do** revisar a 390, 820 y 1440 px, con teclado y sin animaciones.

### Don't:

- **Don't** usar azul, amarillo ni degradados en el texto.
- **Don't** mostrar marcas ajenas: todo producto es AgriStore.
- **Don't** poner puntos de color junto a un estado; bastan las palabras.
- **Don't** inventar testimonios, cifras ni sellos. Una lectura fuera de una cuenta se rotula como «Ejemplo».
- **Don't** agregar una librería de iconos: se dibujan en `Icono.jsx`, a 24 × 24.
- **Don't** poner dos botones principales en la misma página.
