import mongoose from 'mongoose';
import Product, { POCAS_EXISTENCIAS } from './producto.model.js';
import { ORDENES } from './productos.schema.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';
import { palabrasSinAcentos } from '../../libs/busqueda.js';
import { conOferta, esOferta, ofertaVigente, precioCobrado } from './ofertas.js';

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

// Catálogo público con búsqueda, filtros, orden y paginación opcional.
// Los precios se filtran y ordenan por lo que se cobra: el de oferta, si está vigente.
export const getProducts = async (req, res) => {
    const { q, category, minPrice, maxPrice, inStock, lowStock, onSale, featured, ids, sort, page, limit } = req.validatedQuery;
    const ahora = new Date();
    const id = (valor) => new mongoose.Types.ObjectId(valor);

    const filtro = {};
    if (category) filtro.category = id(category);
    if (ids) filtro._id = { $in: ids.map(id) };
    if (inStock === 'true') filtro.stock = { $gt: 0 };
    if (lowStock === 'true') filtro.stock = { ...filtro.stock, $lte: POCAS_EXISTENCIAS };
    if (featured === 'true') filtro.featured = true;
    if (onSale === 'true') Object.assign(filtro, { 'offer.endsAt': { $gt: ahora }, $expr: esOferta(ahora) });

    const cobrado = {};
    if (minPrice !== undefined) cobrado.$gte = minPrice;
    if (maxPrice !== undefined) cobrado.$lte = maxPrice;

    const pag = resolverPaginacion({ page, limit });
    const buscar = async (condiciones, orden) => {
        const etapas = [{ $match: condiciones }, { $set: { cobrado: precioCobrado(ahora) } }];
        if (Object.keys(cobrado).length) etapas.push({ $match: { cobrado } });
        const [encontrados, [conteo]] = await Promise.all([
            Product.aggregate([
                ...etapas,
                { $sort: orden },
                { $skip: pag.skip },
                { $limit: pag.limit },
                // El listado lleva cuántas reseñas hay; su texto se pide con el producto
                { $set: { reviewsCount: { $size: { $ifNull: ['$reviews', []] } } } },
                { $unset: ['reviews', 'cobrado', '__v'] },
            ]),
            Product.aggregate([...etapas, { $count: 'total' }]),
        ]);
        await Product.populate(encontrados, POPULATE);
        return [encontrados.map((p) => conOferta(p, ahora)), conteo?.total ?? 0];
    };

    let items, total;
    if (q) {
        // Con búsqueda de texto, por defecto se ordena por relevancia
        [items, total] = await buscar({ ...filtro, $text: { $search: q } }, sort ? ORDENES[sort] : { score: { $meta: 'textScore' }, _id: 1 });
        const tolerante = total === 0 ? await filtroSinAcentos(q) : null;
        if (tolerante) [items, total] = await buscar({ ...filtro, ...tolerante }, ORDENES[sort || 'nombre']);
    } else {
        [items, total] = await buscar(filtro, ORDENES[sort || 'recientes']);
    }

    enviarPagina(res, items, total, pag);
};

export const getProduct = async (req, res) => {
    const product = await Product.findById(req.params.id).populate(POPULATE).lean();
    if (!product) return notFound(res);
    res.json(conOferta(product));
};

const ofertaNoMenor = (res) =>
    res.status(400).json({ message: 'El precio de oferta debe ser menor al precio normal', code: 'INVALID_OFFER' });

export const createProduct = async (req, res) => {
    const error = await validarReferencias(req.body);
    if (error) return res.status(404).json({ message: error });
    if (req.body.offer && req.body.offer.price >= req.body.price) return ofertaNoMenor(res);

    const product = await Product.create({ ...req.body, user: req.user.id });
    res.status(201).json(product);
};

export const updateProduct = async (req, res) => {
    const error = await validarReferencias(req.body);
    if (error) return res.status(404).json({ message: error });

    const cambios = { ...req.body };
    if ('price' in cambios || cambios.offer) {
        const actual = await Product.findById(req.params.id).select('price offer').lean();
        if (!actual) return notFound(res);
        const offer = 'offer' in cambios ? cambios.offer : ofertaVigente(actual);
        if (offer && offer.price >= (cambios.price ?? actual.price)) return ofertaNoMenor(res);
    }

    const product = await Product.findByIdAndUpdate(req.params.id, cambios, { returnDocument: 'after', runValidators: true }).populate(POPULATE);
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
