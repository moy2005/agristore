# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Productores con invernadero**, pequeños y medianos: compran insumos y quieren ver y controlar riego, ventana y ventilación desde el celular, muchas veces a pleno sol y con una mano.
- **Compradores de productos agrícolas**: buscan un insumo concreto (semilla, fertilizante, riego, herramienta) y no necesitan tener invernadero.

Público de México; el sitio está en español y los precios en pesos mexicanos.

## Product Purpose

Tienda en línea de insumos agrícolas que además controla invernaderos. El éxito de quien entra por primera vez es llegar al catálogo y encontrar lo que busca.

## Positioning

La misma tienda que vende el insumo permite operar el invernadero: el kit con ESP32 que se compra en el catálogo se controla desde la cuenta del cliente.

## Operating Context

- Catálogo con 12 categorías. El inicio muestra hasta 8, en el orden que se les asigne; el catálogo las muestra todas.
- El invernadero reporta temperatura, humedad del aire, humedad del suelo y luz. Desde el panel se abre o cierra la ventana, se activa el riego y se regulan dos ventiladores.
- Roles: visitante, cliente y administrador.

## Capabilities and Constraints

- Carrito sin cuenta; para pagar se inicia sesión. El pago es simulado: no se cobra ni se guardan tarjetas.
- Envío de $150 y gratis desde $1,500.
- Un dispositivo está en línea si reportó en los últimos 2 minutos. El panel consulta cada 3 segundos.
- React 19 y Vite. Alojamiento en planes gratuitos: el peso de cada página importa.

## Brand Commitments

- El nombre es **AgriStore** y el logotipo es el brote de dos hojas. Todos los productos son de la marca AgriStore.
- Verdes frescos, sin azul ni amarillo. Letras Gabarito (títulos) y Figtree (texto).
- Tono claro y directo, de tú.

## Evidence on Hand

- Catálogo real en la base: 63 productos con ficha técnica, precio e imagen propia.
- No hay testimonios, clientes, premios, antigüedad ni cifras de resultados. No se inventan.
- No existen negociaciones entre miembros ni boletín por correo. No se ofrecen.
- Las lecturas del invernadero que aparezcan fuera de una cuenta se rotulan como ejemplo.

## Product Principles

1. El catálogo primero: toda página pública deja un camino corto hacia un producto.
2. Lo que se muestra existe: ningún dato, función o promesa sin respaldo.
3. El control del invernadero se entiende de un vistazo y se usa con el pulgar.
4. Una sola acción principal por página.
5. Rápido con mala señal: se descarga solo lo que se ve.

## Accessibility & Inclusion

Contraste AA, uso completo con teclado, objetivos táctiles de 44 px y respeto a `prefers-reduced-motion`.
