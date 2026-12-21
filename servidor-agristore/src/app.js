// Este archivo configura la aplicación principal de Express para el backend.
// Aquí se incluyen middlewares como morgan, cors y cookie-parser, y se montan las rutas de autenticación y tareas.
// Esto actúa como el núcleo del servidor, manejando la configuración global y la integración de rutas.

// Importar módulos principales
import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import { connectDB, ensureDB } from "./db/connection.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import saludRoutes from "./modules/salud/salud.routes.js";
import { FRONTEND_URL, SESSION_SECRET } from "./config/env.js";
import authRoutes from "./modules/auth/auth.routes.js";
import productRoutes from "./modules/catalogo/productos.routes.js";
import ventasRoutes from "./modules/ventas/ventas.routes.js";
import categoryRoutes from "./modules/catalogo/categorias.routes.js";
import marcaRoutes from "./modules/catalogo/marcas.routes.js";
import visionRoutes from "./modules/empresa/vision.routes.js";
import misionRoutes from "./modules/empresa/mision.routes.js";
import politicasRoutes from "./modules/empresa/politicas.routes.js";
import preguntasFre from "./modules/empresa/preguntas.routes.js";
import dispositivo from "./modules/iot/dispositivos.routes.js";
import ubicacion from "./modules/empresa/ubicacion.routes.js";
import redesSociales from "./modules/empresa/redes-sociales.routes.js";
import estadoDispositivo from "./modules/iot/estados.routes.js"
import historialAcciones from "./modules/iot/historial.routes.js"
import mqttRoutes from "./modules/iot/mqtt.routes.js"
import actuatorRoutes from "./modules/iot/dispositivos.routes.js";


const app = express();

// aactuakizacion de coors
//app.use(cors({
  //origin:true,
  //credentials:true
//}));
// cjbkdsbjkdsbvjkdjbv
// jnkdsjkvbbkds

// Replace your current CORS configuration with this
const allowedOrigins = FRONTEND_URL.split(",").map((o) => o.trim()).filter(Boolean);

// Add development origins for local testing
if (process.env.NODE_ENV !== 'production') {
  // Add common development ports
  ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081', 'http://localhost:8080'].forEach(origin => {
    if (!allowedOrigins.includes(origin)) {
      allowedOrigins.push(origin);
    }
  });
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      
      // Check if the origin is in the allowed list
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        const error = new Error(`Origen no permitido por CORS: ${origin}`);
        error.name = "CorsError";
        callback(error);
      }
    },
    credentials: true, // Allow credentials
  })
);

app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// Salud del servicio (antes de exigir la base de datos, para poder reportar su estado)
app.use("/api", saludRoutes);

// Conexión a la base de datos antes de cualquier ruta (necesario en serverless)
app.use(ensureDB);

// Configuración de la sesión
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      // Reutiliza la conexión de Mongoose cuando esté lista
      clientPromise: connectDB().then((m) => m.connection.getClient()),
      collectionName: "sessions",
      ttl: 10 * 60, // 10 minutos
      autoRemove: "native",
    }),
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 10 * 60 * 1000, // 10 minutos
    },
  })
);

// Montar las rutas
app.use("/api", authRoutes);
app.use("/api", productRoutes);
app.use("/api", ventasRoutes);
app.use("/api", categoryRoutes);
app.use("/api", marcaRoutes);
app.use("/api", visionRoutes);
app.use("/api", misionRoutes);
app.use("/api", politicasRoutes);
app.use("/api", preguntasFre);
app.use("/api", dispositivo);
app.use("/api", ubicacion);
app.use("/api", redesSociales);
app.use("/api", estadoDispositivo);
app.use("/api",historialAcciones)
app.use("/api",mqttRoutes)
app.use('/api/actuadores', actuatorRoutes);

// Rutas inexistentes y errores no controlados
app.use(notFound);
app.use(errorHandler);

export default app;
