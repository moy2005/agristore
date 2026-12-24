import mongoose from 'mongoose';
import Category from './categoria.model.js';
import Product from './producto.model.js';

// Lugares del mosaico del inicio
export const MAXIMO_EN_INICIO = 8;

const noEncontrada = (res) => res.status(404).json({ message: 'Categoría no encontrada', code: 'CATEGORY_NOT_FOUND' });

// «riego» y «Riego», o «Hidroponia» e «Hidroponía», son el mismo nombre
const nombreOcupado = (name, excepto) =>
    Category.exists({ name, ...(excepto && { _id: { $ne: excepto } }) }).collation({ locale: 'es', strength: 1 });

const repetida = (res) => res.status(409).json({ message: 'Ya hay una categoría con ese nombre', code: 'CATEGORY_EXISTS' });

const inicioLleno = async (excepto) =>
    (await Category.countDocuments({ featured: true, ...(excepto && { _id: { $ne: excepto } }) })) >= MAXIMO_EN_INICIO;

const sinLugar = (res) =>
    res.status(409).json({ message: `El inicio muestra hasta ${MAXIMO_EN_INICIO} categorías. Apaga una para agregar otra`, code: 'HOME_FULL' });

// Todas, en su orden, con cuántos productos tiene cada una
export const getCategories = async (req, res) => {
    const [categorias, conteos] = await Promise.all([
        Category.find({}).sort({ order: 1, name: 1 }).lean(),
        Product.aggregate([{ $group: { _id: '$category', productos: { $sum: 1 } } }]),
    ]);
    const porCategoria = new Map(conteos.map((c) => [String(c._id), c.productos]));
    res.json(categorias.map((c) => ({ ...c, productos: porCategoria.get(String(c._id)) ?? 0 })));
};

export const getCategoryById = async (req, res) => {
    const categoria = await Category.findById(req.params.id).lean();
    if (!categoria) return noEncontrada(res);
    res.json({ ...categoria, productos: await Product.countDocuments({ category: categoria._id }) });
};

// Entra al final de la lista
export const createCategory = async (req, res) => {
    if (await nombreOcupado(req.body.name)) return repetida(res);
    if (req.body.featured && (await inicioLleno())) return sinLugar(res);
    const ultima = await Category.findOne().sort({ order: -1 }).select('order').lean();
    const categoria = await Category.create({ ...req.body, order: (ultima?.order ?? 0) + 1 });
    res.status(201).json({ ...categoria.toJSON(), productos: 0 });
};

export const updateCategory = async (req, res) => {
    const { id } = req.params;
    if (req.body.name && (await nombreOcupado(req.body.name, id))) return repetida(res);
    if (req.body.featured && (await inicioLleno(id))) return sinLugar(res);
    const categoria = await Category.findByIdAndUpdate(id, req.body, { returnDocument: 'after', runValidators: true });
    if (!categoria) return noEncontrada(res);
    res.json(categoria);
};

// Recibe los ids en su nuevo orden
export const orderCategories = async (req, res) => {
    const { matchedCount } = await Category.bulkWrite(
        req.body.ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i + 1 } } } })),
    );
    if (matchedCount < req.body.ids.length) return noEncontrada(res);
    res.sendStatus(204);
};

// Una categoría con productos solo se elimina diciendo a cuál pasan (?moverA=): ninguno queda sin categoría
export const deleteCategory = async (req, res) => {
    const { id } = req.params;
    const { moverA } = req.validatedQuery;
    if (!(await Category.exists({ _id: id }))) return noEncontrada(res);
    if (moverA === id) return res.status(400).json({ message: 'Elige otra categoría para sus productos', code: 'INVALID_TARGET' });
    if (moverA && !(await Category.exists({ _id: moverA }))) {
        return res.status(404).json({ message: 'La categoría elegida ya no existe', code: 'TARGET_NOT_FOUND' });
    }

    let productos = 0;
    await mongoose.connection.transaction(async (session) => {
        productos = await Product.countDocuments({ category: id }).session(session);
        if (productos && !moverA) return;
        if (productos) await Product.updateMany({ category: id }, { category: moverA }, { session });
        await Category.deleteOne({ _id: id }, { session });
    });
    if (productos && !moverA) {
        return res.status(409).json({
            message: `Tiene ${productos} ${productos === 1 ? 'producto' : 'productos'}: elige a qué categoría pasan`,
            code: 'CATEGORY_HAS_PRODUCTS',
            productos,
        });
    }
    res.sendStatus(204);
};
