import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProductsRequest } from '../../api/products';
import { useCategories } from '../../context/CategoryContext';
import { useMarcas } from '../../context/MarcaContext';
import { mensajeDeError, totalDe } from '../../lib/formato';
import ProductsGrid from './ProductsGrid';
import Paginacion from '../../components/tienda/Paginacion';
import '../../styles/products.css';
import '../../styles/tienda.css';

const POR_PAGINA = 12;
const ORDENES = [
    ['', 'Más relevantes'],
    ['recientes', 'Más recientes'],
    ['precio_asc', 'Precio: menor a mayor'],
    ['precio_desc', 'Precio: mayor a menor'],
    ['mejor_valorados', 'Mejor valorados'],
    ['nombre', 'Nombre (A-Z)'],
];

// Los filtros viven en la URL: se pueden compartir y el botón Atrás funciona
function CatalogPage() {
    const [params, setParams] = useSearchParams();
    const { categories, getCategories } = useCategories();
    const { marcas, getMarcas } = useMarcas();
    const [datos, setDatos] = useState({ cargando: true, productos: [], total: 0, error: null });
    const [busqueda, setBusqueda] = useState(params.get('q') || '');

    const filtros = Object.fromEntries(['q', 'category', 'marca', 'sort', 'inStock', 'minPrice', 'maxPrice'].map((k) => [k, params.get(k) || '']));
    const pagina = Number(params.get('page')) || 1;
    const clave = params.toString();

    useEffect(() => {
        // Carga de apoyo: si falla, la lista queda vacía y la página sigue funcionando
        getCategories().catch(() => {});
        getMarcas().catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al entrar
    }, []);

    useEffect(() => setBusqueda(params.get('q') || ''), [params]);

    useEffect(() => {
        let activo = true;
        setDatos((d) => ({ ...d, cargando: true }));
        const consulta = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));
        getProductsRequest({ ...consulta, page: pagina, limit: POR_PAGINA })
            .then((res) => activo && setDatos({ cargando: false, productos: res.data, total: totalDe(res), error: null }))
            .catch((err) => activo && setDatos({ cargando: false, productos: [], total: 0, error: mensajeDeError(err, 'No se pudo cargar el catálogo') }));
        return () => { activo = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- la URL resume todos los filtros
    }, [clave]);

    const actualizar = (cambios) => {
        const siguiente = new URLSearchParams(params);
        for (const [k, v] of Object.entries(cambios)) {
            if (v) siguiente.set(k, v);
            else siguiente.delete(k);
        }
        if (!('page' in cambios)) siguiente.delete('page');
        setParams(siguiente);
    };

    const cambiarPagina = (n) => {
        actualizar({ page: n > 1 ? String(n) : '' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const hayFiltros = Object.values(filtros).some(Boolean);
    const categoria = categories.find((c) => c._id === filtros.category);
    const { cargando, productos, total, error } = datos;

    return (
        <section className="tienda-pagina tienda-pagina--ancha">
            <header className="tienda-cabecera">
                <div>
                    <h1 className="tienda-titulo">{categoria ? categoria.name : 'Catálogo'}</h1>
                    <p className="tienda-nota" aria-live="polite">
                        {cargando ? 'Buscando…' : `${total} ${total === 1 ? 'producto' : 'productos'}${filtros.q ? ` para "${filtros.q}"` : ''}`}
                    </p>
                </div>
            </header>

            <form className="tienda-filtros" role="search" onSubmit={(e) => { e.preventDefault(); actualizar({ q: busqueda.trim() }); }}>
                <label className="tienda-campo tienda-campo--busqueda">
                    <span>Buscar</span>
                    <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Fertilizante, semilla, cintilla…" maxLength={100} />
                </label>
                <label className="tienda-campo">
                    <span>Categoría</span>
                    <select value={filtros.category} onChange={(e) => actualizar({ category: e.target.value })}>
                        <option value="">Todas</option>
                        {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                </label>
                <label className="tienda-campo">
                    <span>Marca</span>
                    <select value={filtros.marca} onChange={(e) => actualizar({ marca: e.target.value })}>
                        <option value="">Todas</option>
                        {marcas.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                </label>
                <label className="tienda-campo">
                    <span>Ordenar por</span>
                    <select value={filtros.sort} onChange={(e) => actualizar({ sort: e.target.value })}>
                        {ORDENES.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                    </select>
                </label>
                <label className="tienda-check">
                    <input type="checkbox" checked={filtros.inStock === 'true'} onChange={(e) => actualizar({ inStock: e.target.checked ? 'true' : '' })} />
                    <span>Solo disponibles</span>
                </label>
                {hayFiltros && (
                    <button type="button" className="tienda-enlace" onClick={() => { setBusqueda(''); setParams({}); }}>Quitar filtros</button>
                )}
            </form>

            {error && <p className="tienda-error" role="alert">{error}</p>}
            {cargando ? (
                <p className="tienda-cargando">Cargando productos…</p>
            ) : productos.length === 0 && !error ? (
                <div className="tienda-vacio">
                    <h2>No encontramos productos</h2>
                    <p>Prueba con otra búsqueda o quita algunos filtros.</p>
                </div>
            ) : (
                <ProductsGrid products={productos} />
            )}
            <Paginacion pagina={pagina} total={total} porPagina={POR_PAGINA} onCambiar={cambiarPagina} />
        </section>
    );
}

export default CatalogPage;
