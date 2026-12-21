import Mensaje from './mensaje.model.js';
import { transporter } from '../../libs/mailer.js';
import { logger } from '../../libs/logger.js';
import { GMAIL_USER, CONTACT_EMAIL } from '../../config/env.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';

const escapeHtml = (texto = '') =>
    String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const RESPUESTA = { message: 'Gracias, recibimos tu mensaje. Te responderemos pronto.' };

export const enviarMensaje = async (req, res) => {
    const { sitio_web, ...datos } = req.body;

    // Campo trampa lleno: se responde igual que siempre para no darle pistas al bot
    if (sitio_web) {
        logger.warn({ ip: req.ip }, 'Mensaje de contacto descartado por el campo trampa');
        return res.status(201).json(RESPUESTA);
    }

    const mensaje = await Mensaje.create(datos);

    try {
        await transporter.sendMail({
            from: `"AgriStore" <${GMAIL_USER}>`,
            to: CONTACT_EMAIL,
            replyTo: { name: datos.nombre, address: datos.email },
            subject: `Contacto: ${datos.asunto}`,
            html: `<p><strong>${escapeHtml(datos.nombre)}</strong> (${escapeHtml(datos.email)}${datos.telefono ? `, ${escapeHtml(datos.telefono)}` : ''}) escribió:</p>
<p style="white-space:pre-wrap">${escapeHtml(datos.mensaje)}</p>`,
        });
    } catch (error) {
        // El mensaje ya quedó guardado y se ve en el panel
        logger.error({ err: error, mensaje: mensaje._id }, 'No se pudo enviar el aviso de contacto');
    }

    res.status(201).json(RESPUESTA);
};

export const listarMensajes = async (req, res) => {
    const { leido } = req.validatedQuery;
    const filtro = leido === undefined ? {} : { leido };
    const pag = resolverPaginacion(req.validatedQuery);
    const [items, total] = await Promise.all([
        Mensaje.find(filtro).sort({ createdAt: -1 }).skip(pag.skip).limit(pag.limit).lean(),
        Mensaje.countDocuments(filtro),
    ]);
    enviarPagina(res, items, total, pag);
};

export const marcarLeido = async (req, res) => {
    const mensaje = await Mensaje.findByIdAndUpdate(req.params.id, { leido: req.body.leido }, { returnDocument: 'after' });
    if (!mensaje) return res.status(404).json({ message: 'Mensaje no encontrado', code: 'NOT_FOUND' });
    res.json(mensaje);
};

export const borrarMensaje = async (req, res) => {
    const mensaje = await Mensaje.findByIdAndDelete(req.params.id);
    if (!mensaje) return res.status(404).json({ message: 'Mensaje no encontrado', code: 'NOT_FOUND' });
    res.sendStatus(204);
};
