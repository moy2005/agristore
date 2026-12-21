/* eslint-disable react/prop-types */

// Paginación simple: anterior / página actual / siguiente
export default function Paginacion({ pagina, total, porPagina, onCambiar }) {
    const paginas = Math.max(1, Math.ceil(total / porPagina));
    if (paginas <= 1) return null;
    return (
        <nav className="tienda-paginacion" aria-label="Paginación">
            <button type="button" onClick={() => onCambiar(pagina - 1)} disabled={pagina <= 1}>Anterior</button>
            <span aria-current="page">Página {pagina} de {paginas}</span>
            <button type="button" onClick={() => onCambiar(pagina + 1)} disabled={pagina >= paginas}>Siguiente</button>
        </nav>
    );
}
