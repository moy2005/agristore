// Carga el catálogo inicial (categorías y productos) y los textos de la tienda en la base de MONGODB_URI.
//
//   npm run seed
//
// Es idempotente: busca por nombre y actualiza descripción, precio, ficha e imágenes, pero
// conserva el stock, las reseñas y el rating de los productos que ya existían. Los textos
// (misión, visión, preguntas y políticas) solo se cargan si no hay ninguno. Nunca borra.
// Requiere un administrador (npm run crear-admin), que queda como autor de los productos.

import mongoose from 'mongoose';
import { MONGODB_URI } from '../src/config/env.js';
import User from '../src/modules/auth/user.model.js';
import Category from '../src/modules/catalogo/categoria.model.js';
import Product from '../src/modules/catalogo/producto.model.js';
import Mision from '../src/modules/empresa/mision.model.js';
import Vision from '../src/modules/empresa/vision.model.js';
import FAQ from '../src/modules/empresa/pregunta.model.js';
import Politica from '../src/modules/empresa/politica.model.js';
import { categorias, productos, slugDe } from './datos/catalogo.js';
import { mision, vision, preguntas, politicas } from './datos/contenido.js';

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
        for (const [i, { slug, name, description, featured = false }] of categorias.entries()) {
            // Orden e inicio solo al crear: después los decide quien administra la tienda
            const r = await upsert(Category, { name }, { description, image: `/img/categorias/${slug}.webp` }, { order: i + 1, featured });
            idCategoria[slug] = r.value._id;
        }

        // Categorías cargadas antes de que existieran el orden y el inicio
        for (const [i, { name, featured = false }] of categorias.entries()) {
            await Category.updateOne({ name, order: { $exists: false } }, { $set: { order: i + 1, featured } });
        }

        let nuevos = 0;
        for (const { categoria, stock, featured = false, oferta, ...p } of productos) {
            // Una oferta vale hasta el final del día, hora del centro de México
            const offer = oferta ? { price: oferta.price, endsAt: new Date(`${oferta.hasta}T23:59:59-06:00`) } : null;
            const r = await upsert(
                Product,
                { name: p.name },
                { ...p, category: idCategoria[categoria], images: [`/img/productos/${slugDe(p.name)}.webp`] },
                { stock, featured, offer, user: admin._id },
            );
            // Productos cargados antes de que existiera la sección del inicio
            await Product.updateOne({ name: p.name, featured: { $exists: false } }, { $set: { featured } });
            // …y antes de las ofertas
            await Product.updateOne({ name: p.name, offer: { $exists: false } }, { $set: { offer } });
            if (!r.lastErrorObject?.updatedExisting) nuevos += 1;
        }

        // Todo es marca AgriStore: se retira el campo que apuntaba a otras marcas
        await Product.collection.updateMany({ marca: { $exists: true } }, { $unset: { marca: '' } });

        // Productos cuyo autor ya no existe (p. ej. una cuenta borrada) pasan al administrador
        const autores = await Product.distinct('user');
        const existentes = new Set((await User.find({ _id: { $in: autores } }).select('_id').lean()).map((u) => String(u._id)));
        const huerfanos = autores.filter((id) => !existentes.has(String(id)));
        if (huerfanos.length) await Product.updateMany({ user: { $in: huerfanos } }, { $set: { user: admin._id } });

        // Textos: solo la primera vez, para no deshacer lo que se edite en el panel
        const textos = [
            [Mision, [{ title: 'Misión', description: mision }]],
            [Vision, [{ title: 'Visión', description: vision }]],
            [FAQ, preguntas],
            [Politica, politicas],
        ];
        let cargados = 0;
        for (const [Modelo, lista] of textos) {
            if (await Modelo.exists({})) continue;
            await Modelo.create(lista.map((doc) => ({ ...doc, user: admin._id })));
            cargados += lista.length;
        }

        console.log(`Base: ${base}`);
        console.log(`Categorías: ${categorias.length} · Productos: ${productos.length} (${nuevos} nuevos) · Textos: ${cargados} nuevos`);
    }
} finally {
    await mongoose.disconnect();
}
