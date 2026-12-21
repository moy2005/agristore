// Importar dependencias
import app from './app.js';
import { connectDB } from './db/connection.js'; 

// Conectar a la base de datos
connectDB();

// Iniciar el servidor
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log('Server on port', PORT);
});

