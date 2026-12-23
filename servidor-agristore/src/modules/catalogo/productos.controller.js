import mongoose from 'mongoose';
import Product from './producto.model.js';
import { ORDENES } from './productos.schema.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';
import { palabrasSinAcentos } from '../../libs/busqueda.js';

const POPULATE = { path: 'category', select: 'name description' };

const notFound = (res) => res.status(404).json({ message: 'Producto no encontrado', code: 'PRODUCT_NOT_FOUND' });

// Verifica que exista la categoría indicada (si viene en el cuerpo)
const validarReferencias = async ({ category }) => {
    if (category && !(await mongoose.model('Category').exists({ _id: category }))) return 'Categoría no encontrada';
    return null;
};

// Todas las palabras deben aparecer en el nombre, la descripción o la categoría
const filtroSinAcentos = async (q) => {
    const palabras = palabrasSinAcentos(q);
    if (!palabras.length) return null;
    const categorias = await mongoose.model('Category').find({}).select('name').lean();
    return {
        $and: palabras.map((palabra) => ({
            $or: [{ name: palabra }, { description: palabra }, { category: { $in: categorias.filter((c) => palabra.test(c.name)).map((c) => c._id) } }],
        })),
    };
};

// Catálogo público con búsqueda, filtros, orden y paginación opcional
export const getProducts = async (req, res) => {
    const { q, category, minPrice, maxPrice, inStock, featured, sort, page, limit } = req.validatedQuery;

    const filtro = {};
    if (category) filtro.category = category;
    if (minPrice !== undefined || maxPrice !== undefined) {
        filtro.price = {};
        if (minPrice !== undefined) filtro.price.$gte = minPrice;
        if (maxPrice !== undefined) filtro.price.$lte = maxPrice;
    }
    if (inStock === 'true') filtro.stock = { $gt: 0 };
    if (featured === 'true') filtro.featured = true;

    const pag = resolverPaginacion({ page, limit });
    const buscar = (condiciones, proyeccion, orden) =>
        Promise.all([
            Product.find(condiciones, proyeccion).sort(orden).skip(pag.skip).limit(pag.limit).populate(POPULATE).lean(),
            Product.countDocuments(condiciones),
        ]);

    let items, total;
    if (q) {
        // Con búsqueda de texto, por defecto se ordena por relevancia
        const relevancia = { score: { $meta: 'textScore' } };
        [items, total] = await buscar({ ...filtro, $text: { $search: q } }, relevancia, sort ? ORDENES[sort] : { ...relevancia, _id: 1 });
        const tolerante = total === 0 ? await filtroSinAcentos(q) : null;
        if (tolerante) [items, total] = await buscar({ ...filtro, ...tolerante }, {}, ORDENES[sort || 'nombre']);
    } else {
        [items, total] = await buscar(filtro, {}, ORDENES[sort || 'recientes']);
    }

    enviarPagina(res, items, total, pag);
};

export const getProduct = async (req, res) => {
    const product = await Product.findById(req.params.id).populate(POPULATE).lean();
    if (!product) return notFound(res);
    res.json(product);
};

export const createProduct = async (req, res) => {
    const error = await validarReferencias(req.body);
    if (error) return res.status(404).json({ message: error });

    const product = await Product.create({ ...req.body, user: req.user.id });
    res.status(201).json(product);
};

export const updateProduct = async (req, res) => {
    const error = await validarReferencias(req.body);
    if (error) return res.status(404).json({ message: error });

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true }).populate(POPULATE);
    if (!product) return notFound(res);
    res.json(product);
};

export const deleteProduct = async (req, res) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return notFound(res);
    res.sendStatus(204);
};

// Una reseña por cliente y producto: si ya existe, se actualiza. El promedio lo calcula el servidor.
export const addReview = async (req, res) => {
    if (req.user.role !== 'cliente') {
        return res.status(403).json({ message: 'Solo los clientes pueden escribir reseñas', code: 'FORBIDDEN' });
    }

    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return notFound(res);

    const autor = await mongoose.model('User').findById(req.user.id).select('realName lastName').lean();
    const userName = autor ? `${autor.realName} ${autor.lastName?.charAt(0) ?? ''}.`.trim() : 'Cliente';

    const existente = product.reviews.find((review) => String(review.user) === req.user.id);
    if (existente) {
        Object.assign(existente, { rating, comment, userName, createdAt: new Date() });
    } else {
        product.reviews.push({ user: req.user.id, userName, rating, comment });
    }

    const suma = product.reviews.reduce((total, review) => total + review.rating, 0);
    product.rating = Math.round((suma / product.reviews.length) * 10) / 10;
    await product.save();

    res.status(existente ? 200 : 201).json(product);
};
