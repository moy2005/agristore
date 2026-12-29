// Registra todos los modelos de Mongoose. Lo usan los scripts de base de datos
// (verificación de índices, respaldo y restauración) sin cargar la app completa.

import '../modules/auth/user.model.js';
import '../modules/auth/password-reset.model.js';
import '../modules/auth/sesion.model.js';
import '../modules/catalogo/categoria.model.js';
import '../modules/catalogo/producto.model.js';
import '../modules/empresa/datos-legales.model.js';
import '../modules/empresa/mision.model.js';
import '../modules/empresa/politica.model.js';
import '../modules/empresa/pregunta.model.js';
import '../modules/empresa/red-social.model.js';
import '../modules/empresa/ubicacion.model.js';
import '../modules/empresa/vision.model.js';
import '../modules/iot/dispositivo.model.js';
import '../modules/iot/estado-dispositivo.model.js';
import '../modules/iot/historial-accion.model.js';
import '../modules/iot/lectura.model.js';
import '../modules/pedidos/pedido.model.js';
import '../modules/contacto/mensaje.model.js';
import '../modules/medicion/conteo.model.js';

import mongoose from 'mongoose';

export const modelos = () => Object.values(mongoose.models);
