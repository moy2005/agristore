// Carga el catálogo inicial (categorías, marcas y productos) en la base de MONGODB_URI.
//
//   npm run seed
//
// Es idempotente: busca por nombre y actualiza descripción, precio, ficha e imágenes, pero
// conserva el stock, las reseñas y el rating de los productos que ya existían. Nunca borra.
// Requiere un administrador (npm run crear-admin), que queda como autor de los productos.

import mongoose from 'mongoose';
import { MONGODB_URI } from '../src/config/env.js';
import User from '../src/modules/auth/user.model.js';
import Category from '../src/modules/catalogo/categoria.model.js';
import Marca from '../src/modules/catalogo/marca.model.js';
import Product from '../src/modules/catalogo/producto.model.js';
import { categorias, marcas, productos } from './datos/catalogo.js';

await mongoose.connect(MONGODB_URI);
const base = mongoose.connection.db.databaseName;

try {
    const admin = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 }).select('_id email').lean();
    if (!admin) {
        console.error('No hay ningún administrador. Créalo primero con: npm run crear-admin -- --email …');
        process.exitCode = 1;
    } else {
        const upsert = (Model, filtro, set, setOnInsert = {}) =>
            Model.findOneAndUpdate(filtro, { $set: set, $setOnInsert: setOnInsert }, { upsert: true, returnDocument: 'after', runValidators: true, includeResultMetadata: true });

        const idCategoria = {};
        for (const { slug, name, description } of categorias) {
            const r = await upsert(Category, { name }, { description });
            idCategoria[slug] = r.value._id;
        }

        const idMarca = {};
        for (const { name, description } of marcas) {
            const r = await upsert(Marca, { name }, { description });
            idMarca[name] = r.value._id;
        }

        let nuevos = 0;
        for (const { categoria, marca, stock, ...p } of productos) {
            const r = await upsert(
                Product,
                { name: p.name },
                { ...p, category: idCategoria[categoria], marca: idMarca[marca], images: [`/img/productos/${categoria}.svg`] },
                { stock, user: admin._id },
            );
            if (!r.lastErrorObject?.updatedExisting) nuevos += 1;
        }

        // Productos cuyo autor ya no existe (p. ej. una cuenta borrada) pasan al administrador
        const autores = await Product.distinct('user');
        const existentes = new Set((await User.find({ _id: { $in: autores } }).select('_id').lean()).map((u) => String(u._id)));
        const huerfanos = autores.filter((id) => !existentes.has(String(id)));
        if (huerfanos.length) await Product.updateMany({ user: { $in: huerfanos } }, { $set: { user: admin._id } });

        console.log(`Base: ${base}`);
        console.log(`Categorías: ${categorias.length} · Marcas: ${marcas.length} · Productos: ${productos.length} (${nuevos} nuevos)`);
    }
} finally {
    await mongoose.disconnect();
}
