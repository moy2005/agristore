import { Link, useLocation } from 'react-router-dom';

// Tabla que en el celular se acomoda en renglones de dos columnas (estilos/admin.css).
// Lleva los papeles de tabla a mano porque una <table> con otra distribución deja de anunciarse como tabla.
export const Tabla = ({ tipo, etiqueta, columnas, children }) => (
  <div className={`tabla tabla--${tipo}`} role="table" aria-label={etiqueta}>
    <div role="rowgroup">
      <div role="row" className="tabla__titulos">
        {columnas.map((texto, i) => (
          <span role="columnheader" key={texto || i} data-columna={texto || undefined}>
            {texto || <span className="solo-lectores">{i === 0 ? 'Foto' : 'Acción'}</span>}
          </span>
        ))}
      </div>
    </div>
    <div role="rowgroup">{children}</div>
  </div>
);

export const Fila = ({ children }) => (
  <div role="row" className="fila">
    {children}
  </div>
);

export const Celda = ({ de, children, ...props }) => (
  <div role="cell" className={`celda-${de}`} {...props}>
    {children}
  </div>
);

// El nombre lleva a la ficha y su zona de clic es todo el renglón. Recuerda los filtros para poder volver a ellos
export const Principal = ({ a, children }) => {
  const { search } = useLocation();
  return (
    <Link to={a} state={{ volver: search }} className="fila__enlace">
      {children}
    </Link>
  );
};

// Señal de que el renglón se abre; el enlace de verdad es el nombre
export const Abrir = ({ children }) => (
  <span className="enlace" aria-hidden="true">
    {children}
  </span>
);
