// Fotos de productos y categorías. El navegador las sube directo a Cloudinary con un permiso firmado
// aquí: el archivo no pasa por este servidor (Vercel limita el cuerpo a 4.5 MB) y la clave secreta no sale de él.
// Documentación de la firma: https://cloudinary.com/documentation/authentication_signatures

import crypto from 'node:crypto';
import { CLOUDINARY } from '../../config/env.js';

// SHA-1 de los parámetros en orden alfabético seguidos de la clave secreta: así lo pide Cloudinary
export const firmar = (parametros, secreto) => {
    const texto = Object.keys(parametros)
        .sort()
        .map((k) => `${k}=${parametros[k]}`)
        .join('&');
    return crypto.createHash('sha1').update(texto + secreto).digest('hex');
};

// El permiso sirve para un solo archivo, con el nombre que se decide aquí, y vence en una hora
export const crearPermiso = ({ nube, clave, secreto }, carpeta, ahora = Date.now()) => {
    const parametros = {
        allowed_formats: 'jpg,png,webp',
        overwrite: 'false',
        public_id: `agristore/${carpeta}/${crypto.randomUUID()}`,
        timestamp: String(Math.floor(ahora / 1000)),
    };
    return {
        url: `https://api.cloudinary.com/v1_1/${nube}/image/upload`,
        campos: { ...parametros, api_key: clave, signature: firmar(parametros, secreto) },
    };
};

export const permisoDeSubida = (req, res) => {
    if (!CLOUDINARY) {
        return res.status(503).json({
            message: 'Aún no se pueden subir fotos: falta conectar el servicio de imágenes',
            code: 'IMAGES_NOT_CONFIGURED',
        });
    }
    res.json(crearPermiso(CLOUDINARY, req.body.carpeta));
};
