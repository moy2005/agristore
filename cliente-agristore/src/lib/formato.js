// Formatos compartidos de la tienda

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const monedaEntera = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

// Los precios sin centavos se escriben cortos: $129, $39.50
export const formatoPrecio = (n) => {
    const valor = Math.round((Number(n) || 0) * 100) / 100;
    return (Number.isInteger(valor) ? monedaEntera : moneda).format(valor);
};

// «Jardinera rectangular 80 cm»: la medida del final no se separa de su número al cambiar de renglón
export const juntarMedida = (nombre) => nombre.replace(/(\d) (\S{1,6})$/, '$1\u00a0$2');

export const formatoFecha = (fecha, conHora = false) =>
    new Date(fecha).toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...(conHora && { hour: '2-digit', minute: '2-digit' }),
    });

// Mismas reglas que el servidor: el total definitivo siempre lo calcula el API
export const ENVIO_GRATIS_DESDE = 1500;
export const COSTO_ENVIO = 150;
export const calcularEnvio = (subtotal) => (subtotal >= ENVIO_GRATIS_DESDE || subtotal === 0 ? 0 : COSTO_ENVIO);

export const ESTADOS_PEDIDO = {
    pagado: { etiqueta: 'Pagado', descripcion: 'Recibimos tu pago y estamos preparando el envío' },
    enviado: { etiqueta: 'Enviado', descripcion: 'Tu pedido va en camino' },
    entregado: { etiqueta: 'Entregado', descripcion: 'El pedido llegó a su destino' },
    cancelado: { etiqueta: 'Cancelado', descripcion: 'El pedido se canceló y no se realizará el cobro' },
};

// Mensaje legible de un error del API
export const mensajeDeError = (error, porDefecto = 'Ocurrió un error. Intenta de nuevo') => {
    // El API responde siempre { message, code } (y errors[] en las validaciones)
    if (error?.esCaptcha || error?.esAviso) return error.message;
    return error?.response?.data?.message || porDefecto;
};

// Lee el total de una respuesta paginada (cabecera X-Total-Count)
export const totalDe = (res) => Number(res.headers?.get('x-total-count') ?? res.data?.length ?? 0);
