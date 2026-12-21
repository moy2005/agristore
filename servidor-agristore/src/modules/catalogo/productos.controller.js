import mongoose from 'mongoose';
import Product from './producto.model.js';
import { ORDENES } from './productos.schema.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';

const POPULATE = [
    { path: 'category', select: 'name description' },
    { path: 'marca', select: 'name description' },
];

const notFound = (res) => res.status(404).json({ message: 'Producto no encontrado', code: 'PRODUCT_NOT_FOUND' });

// Verifica que existan la categoría y la marca indicadas (si vienen en el cuerpo)
const validarReferencias = async ({ category, marca }) => {
    if (category && !(await mongoose.model('Category').exists({ _id: category }))) return 'Categoría no encontrada';
    if (marca && !(await mongoose.model('Marca').exists({ _id: marca }))) return 'Marca no encontrada';
    return null;
};

// Catálogo público con búsqueda, filtros, orden y paginación opcional
export const getProducts = async (req, res) => {
    const { q, category, marca, minPrice, maxPrice, inStock, sort, page, limit } = req.validatedQuery;

    const filtro = {};
    if (q) filtro.$text = { $search: q };
    if (category) filtro.category = category;
    if (marca) filtro.marca = marca;
    if (minPrice !== undefined || maxPrice !== undefined) {
        filtro.price = {};
        if (minPrice !== undefined) filtro.price.$gte = minPrice;
        if (maxPrice !== undefined) filtro.price.$lte = maxPrice;
    }
    if (inStock === 'true') filtro.stock = { $gt: 0 };

    // Con búsqueda de texto, por defecto se ordena por relevancia
    const orden = sort ? ORDENES[sort] : q ? { score: { $meta: 'textScore' }, _id: 1 } : ORDENES.recientes;
    const pag = resolverPaginacion({ page, limit });

    const [items, total] = await Promise.all([
        Product.find(filtro, q ? { score: { $meta: 'textScore' } } : {})
            .sort(orden)
            .skip(pag.skip)
            .limit(pag.limit)
            .populate(POPULATE)
            .lean(),
        Product.countDocuments(filtro),
    ]);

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
