// Este archivo configura la aplicación principal de Express para el backend.
// Aquí se incluyen middlewares como morgan, cors y cookie-parser, y se montan las rutas de autenticación y tareas.
// Esto actúa como el núcleo del servidor, manejando la configuración global y la integración de rutas.

// Importar módulos principales
import express from "express";
import { pinoHttp } from "pino-http";
import { logger } from "./libs/logger.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { connectDB, ensureDB } from "./db/connection.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import { normalizarErrores } from "./middlewares/formato-error.middleware.js";
import { ipReal } from "./middlewares/ip-real.middleware.js";
import { apiLimiter } from "./middlewares/rate-limit.middleware.js";
import { blockMongoOperators } from "./middlewares/sanitize.middleware.js";
import saludRoutes from "./modules/salud/salud.routes.js";
import { FRONTEND_URL } from "./config/env.js";
import authRoutes from "./modules/auth/auth.routes.js";
import productRoutes from "./modules/catalogo/productos.routes.js";
import pedidosRoutes from "./modules/pedidos/pedidos.routes.js";
import contactoRoutes from "./modules/contacto/contacto.routes.js";
import categoryRoutes from "./modules/catalogo/categorias.routes.js";
import imagenesRoutes from "./modules/imagenes/imagenes.routes.js";
import pendientesRoutes from "./modules/administracion/pendientes.routes.js";
import reportesRoutes from "./modules/reportes/reportes.routes.js";
import visionRoutes from "./modules/empresa/vision.routes.js";
import misionRoutes from "./modules/empresa/mision.routes.js";
import politicasRoutes from "./modules/empresa/politicas.routes.js";
import datosLegalesRoutes from "./modules/empresa/datos-legales.routes.js";
import medicionRoutes from "./modules/medicion/medicion.routes.js";
import preguntasFre from "./modules/empresa/preguntas.routes.js";
import dispositivo from "./modules/iot/dispositivos.routes.js";
import ubicacion from "./modules/empresa/ubicacion.routes.js";
import redesSociales from "./modules/empresa/redes-sociales.routes.js";
import estadoDispositivo from "./modules/iot/estados.routes.js"
import historialAcciones from "./modules/iot/historial.routes.js"
import actuatorRoutes from "./modules/iot/actuadores.routes.js";


const app = express();

// Vercel está delante del servidor: se confía en él para saber la IP de quien se conecta. Lo que
// llega desde la tienda pasa antes por Netlify, que manda aparte la IP de quien visita.
app.set("trust proxy", 1);
app.use(ipReal);

// Cabeceras de seguridad (oculta X-Powered-By, nosniff, HSTS, CSP restrictiva para JSON, etc.)
app.use(helmet());

// Toda respuesta de error sale como { message, code }
app.use(normalizarErrores);

// CORS: orígenes permitidos desde FRONTEND_URL (separados por comas)
const allowedOrigins = FRONTEND_URL.split(",").map((o) => o.trim()).filter(Boolean);

// En desarrollo se permiten los puertos locales habituales
if (process.env.NODE_ENV !== 'production') {
  ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081', 'http://localhost:8080'].forEach(origin => {
    if (!allowedOrigins.includes(origin)) {
      allowedOrigins.push(origin);
    }
  });
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Peticiones sin origen (ESP32, curl, apps móviles)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        const error = new Error(`Origen no permitido por CORS: ${origin}`);
        error.name = "CorsError";
        callback(error);
      }
    },
    credentials: true,
    // Cabeceras de paginación legibles desde el navegador
    exposedHeaders: ["X-Total-Count", "X-Page", "X-Per-Page"],
  })
);

// Registro de peticiones (sin cabeceras de autenticación ni cookies); /api/health no se registra
app.use(
  pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === "/api/health" },
    customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info"),
    serializers: {
      req: (req) => ({ method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }),
);
// Límite del cuerpo: el API solo recibe JSON pequeño (las imágenes van a un servicio externo)
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Rechaza operadores de MongoDB en la entrada (inyección NoSQL)
app.use(blockMongoOperators);

// Los buscadores usan el API para dibujar la tienda, pero sus respuestas no son páginas
app.use("/api", (req, res, next) => {
  res.set("X-Robots-Tag", "noindex");
  next();
});

// Tope general de peticiones por IP
app.use("/api", apiLimiter);

// Salud del servicio (antes de exigir la base de datos, para poder reportar su estado)
app.use("/api", saludRoutes);

// Conexión a la base de datos antes de cualquier ruta (necesario en serverless)
app.use(ensureDB);

// Montar las rutas
app.use("/api", authRoutes);
app.use("/api", productRoutes);
app.use("/api", pedidosRoutes);
app.use("/api", contactoRoutes);
app.use("/api", categoryRoutes);
app.use("/api", imagenesRoutes);
app.use("/api", pendientesRoutes);
app.use("/api", reportesRoutes);
app.use("/api", visionRoutes);
app.use("/api", misionRoutes);
app.use("/api", politicasRoutes);
app.use("/api", datosLegalesRoutes);
app.use("/api", preguntasFre);
app.use("/api", medicionRoutes);
app.use("/api", dispositivo);
app.use("/api", ubicacion);
app.use("/api", redesSociales);
app.use("/api", estadoDispositivo);
app.use("/api",historialAcciones)
app.use('/api/actuadores', actuatorRoutes);

// Rutas inexistentes y errores no controlados
app.use(notFound);
app.use(errorHandler);

export default app;
