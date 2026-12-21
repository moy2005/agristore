// Este archivo configura la conexión a la base de datos MongoDB utilizando Mongoose.
// La función `connectDB` establece la conexión y maneja errores si la conexión falla.

import mongoose from "mongoose";
import { MONGODB_URI } from "../config/env.js";

// Función para conectar a la base de datos MongoDB
export const connectDB = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log("MongoDB conectado");
    } catch (error) {
        console.error("Error al conectar MongoDB:", error);
    }
};

