// Textos iniciales de la tienda. Describen lo que el sistema hace; después se editan en el
// panel (Empresa) y el seed ya no los toca.

export const mision = 'Que cualquier productor encuentre el insumo que busca, sepa para qué sirve y lo reciba en su puerta.';
export const vision = 'Que cuidar un invernadero desde el celular sea tan común como revisar el clima.';

const temas = {
    'Compras y envíos': [
        ['¿Cuánto cuesta el envío?', 'Cuesta $150 por pedido. Es gratis si tu compra llega a $1,500.'],
        ['¿Necesito una cuenta para comprar?', 'Puedes llenar el carrito sin cuenta. Al pagar te pedimos entrar o crear una, y tu carrito se conserva.'],
        ['¿Cómo sé en qué va mi pedido?', 'Entra a Mis pedidos: ahí ves si está pagado, enviado o entregado. También te llega un correo cuando lo confirmas.'],
        ['¿Puedo cancelar un pedido?', 'Sí, mientras no se haya enviado. Lo cancelas tú desde Mis pedidos.'],
    ],
    'Tu cuenta': [
        ['Olvidé mi contraseña, ¿qué hago?', 'En Entrar, elige «Olvidé mi contraseña». Te llega un enlace que dura 30 minutos y sirve una sola vez.'],
        ['¿Guardan los datos de mi tarjeta?', 'No. AgriStore no pide ni guarda datos de tarjetas.'],
    ],
    'Tu invernadero': [
        ['¿Qué necesito para controlarlo desde el celular?', 'El kit invernadero inteligente, una red Wi-Fi y tu cuenta de AgriStore. Agregas el equipo con el código que trae impreso.'],
        ['¿Qué puedo medir y mover?', 'Ves temperatura, humedad del aire y luz. Mueves la ventana, el riego y dos ventiladores. Para medir la humedad del suelo se agrega un sensor que se vende aparte.'],
        ['¿Cómo sé si el equipo se desconectó?', 'Si pasa 2 minutos sin reportar, tu panel lo marca como fuera de línea.'],
        ['¿Otra persona puede ver mi invernadero?', 'Ningún otro cliente puede verlo ni moverlo. El equipo administrador de AgriStore sí tiene acceso.'],
    ],
};

export const preguntas = Object.entries(temas)
    .flatMap(([tema, lista]) => lista.map(([pregunta, respuesta]) => ({ tema, pregunta, respuesta })))
    .map((p, i) => ({ ...p, orden: i + 1 }));

// Términos, privacidad y cookies no van aquí: son páginas fijas del sitio, con su versión
export const politicas = [
    {
        title: 'Envíos',
        resumen: 'El envío cuesta $150 y es gratis desde $1,500.',
        description: `## Costo
El costo se calcula por pedido, sobre el total de tus productos, y lo ves en el carrito antes de pagar.

## Seguimiento
Cada pedido tiene un número propio. En Mis pedidos ves si está pagado, enviado o entregado.`,
    },
    {
        title: 'Cancelaciones',
        resumen: 'Puedes cancelar tu pedido mientras no se haya enviado.',
        description:
            'La cancelación se hace desde Mis pedidos y es inmediata. Una vez enviado, el pedido ya no se puede cancelar desde tu cuenta: escríbenos desde Contacto.',
    },
].map((p, i) => ({ ...p, orden: i + 1 }));
