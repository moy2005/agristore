// Iconos del menú de administración, a la misma medida que los de ui/Icono.jsx
const TRAZOS = {
  '/admin': <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />,
  '/admin/reportes': <path d="M4 20h16M7 16v-5M12 16V5M17 16V9" />,
  '/admin/pedidos': <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" />,
  '/admin/productos': <path d="M12 20v-9M12 13C12 8 9 6 4 6c0 5 3 7 8 7zM12 11c0-4 3-6 8-6 0 5-3 7-8 7" />,
  '/admin/categorias': <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  '/admin/usuarios': <path d="M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4.5 20c.6-4 3.5-6 7.5-6s6.9 2 7.5 6" />,
  '/admin/dispositivos': <path d="M4 20V11a8 7 0 0 1 16 0v9zM12 4v16" />,
  '/admin/mensajes': <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  '/admin/contenido': <path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6" />,
};

const IconoMenu = ({ de }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {TRAZOS[de]}
  </svg>
);

export default IconoMenu;
