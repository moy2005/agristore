// Iconos de línea del sitio, dibujados a la misma medida (24 × 24).
const TRAZOS = {
  lupa: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  carrito: (
    <>
      <path d="M3 4h2.4l2.2 11h10.6l2-7.6H6.3" />
      <circle cx="9" cy="19.4" r="1.3" />
      <circle cx="17" cy="19.4" r="1.3" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  filtros: <path d="M4 7h16M7 12h10M10 17h4" />,
  menos: <path d="M6 12h12" />,
  mas: <path d="M12 6v12M6 12h12" />,
  derecha: <path d="m9.5 6 6 6-6 6" />,
  abajo: <path d="m6 9.5 6 6 6-6" />,
};

function Icono({ nombre, tamano = 24, grosor = 2 }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRAZOS[nombre]}
    </svg>
  );
}

export default Icono;
