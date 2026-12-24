import { useMemo, useState, useSyncExternalStore } from 'react';
import { analizar } from '../../lib/reportes/analisis';
import { toast } from '../../lib/avisos';
import { alternarParte, alternarSeccion, cualEs, elegir, nombreDeArchivo, SECCIONES, sinNombres } from '../../lib/exportar/opciones';
import { crearExcel } from '../../lib/exportar/excel';
import VistaPrevia from '../exportar/VistaPrevia.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import Interruptor from '../ui/Interruptor.jsx';
import Segmento from '../ui/Segmento.jsx';
import '../../estilos/exportar.css';

const FORMATOS = {
  pdf: { nombre: 'PDF', texto: 'Con diseño, para presentar', crear: async (datos) => (await import('../../lib/exportar/pdf.jsx')).crearPdf(datos), extension: 'pdf' },
  excel: { nombre: 'Excel', texto: 'Con fórmulas, para trabajar', crear: crearExcel, extension: 'xlsx' },
};

const NOMBRE_DE_PARTE = { grafica: 'Gráfica', tabla: 'Tabla' };

const ANCHA = window.matchMedia('(min-width: 1000px)'); // debe coincidir con exportar.css
const useAncha = () =>
  useSyncExternalStore(
    (avisar) => {
      ANCHA.addEventListener('change', avisar);
      return () => ANCHA.removeEventListener('change', avisar);
    },
    () => ANCHA.matches,
  );

function descargar(archivo, nombre) {
  const url = URL.createObjectURL(archivo);
  Object.assign(document.createElement('a'), { href: url, download: nombre }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Elegir formato y secciones del reporte, y ver cómo queda antes de descargarlo
function Exportar({ datos, analisis, alCerrar }) {
  const [formato, setFormato] = useState('pdf');
  const [incluye, setIncluye] = useState(() => elegir('todo'));
  const [conNombres, setConNombres] = useState(true);
  const [estado, setEstado] = useState('listo');
  const ancha = useAncha();
  const vacio = SECCIONES.every(({ clave }) => incluye[clave].length === 0);
  const { nombre, crear, extension } = FORMATOS[formato];

  const contenido = useMemo(() => {
    const visibles = conNombres ? datos : { ...datos, clientes: sinNombres(datos.clientes) };
    return { datos: visibles, analisis: conNombres ? analisis : analizar(visibles), incluye };
  }, [datos, analisis, conNombres, incluye]);

  const alDescargar = async (cerrar) => {
    setEstado('creando');
    try {
      descargar(await crear(contenido), `${nombreDeArchivo(datos.periodo)}.${extension}`);
      toast.success(`Se descargó el ${nombre}`);
      cerrar();
    } catch {
      setEstado('error');
    }
  };

  return (
    <Dialogo titulo="Exportar reporte" clase="exportar" alCerrar={alCerrar}>
      {(cerrar) => (
        <>
          <div className="exportar__opciones">
            <div className="exportar__formatos" role="radiogroup" aria-label="Formato">
              {Object.entries(FORMATOS).map(([clave, f]) => (
                <label key={clave}>
                  <input type="radio" name="formato" checked={formato === clave} onChange={() => setFormato(clave)} />
                  <b>{f.nombre}</b>
                  <span>{f.texto}</span>
                </label>
              ))}
            </div>
            <div className="exportar__cual">
              <h3>Qué incluir</h3>
              <Segmento
                etiqueta="Qué incluir"
                opciones={[
                  ['todo', 'Todo'],
                  ['graficas', 'Solo gráficas'],
                  ['tablas', 'Solo tablas'],
                ]}
                valor={cualEs(incluye)}
                alCambiar={(cual) => setIncluye(elegir(cual))}
              />
            </div>
            <ul className="exportar__secciones">
              {SECCIONES.map((seccion) => (
                <li key={seccion.clave}>
                  <label>
                    <input type="checkbox" checked={incluye[seccion.clave].length > 0} onChange={() => setIncluye(alternarSeccion(incluye, seccion))} />
                    {seccion.nombre}
                  </label>
                  {seccion.partes.map((parte) => (
                    <button key={parte} type="button" data-parte={parte} aria-pressed={incluye[seccion.clave].includes(parte)} aria-label={`${NOMBRE_DE_PARTE[parte]} de ${seccion.nombre}`} onClick={() => setIncluye(alternarParte(incluye, seccion, parte))}>
                      {NOMBRE_DE_PARTE[parte]}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
            {incluye.clientes.length > 0 && (
              <Interruptor activo={conNombres} alCambiar={setConNombres}>
                Nombres de clientes
                <small>Apágalo si lo vas a compartir fuera.</small>
              </Interruptor>
            )}
            {estado === 'error' && (
              <p className="nota-error" role="alert">
                No se pudo crear el archivo. Revisa tu conexión e inténtalo otra vez.
              </p>
            )}
            <div className="exportar__acciones">
              <button type="button" className="boton-contorno" onClick={cerrar}>
                Cancelar
              </button>
              <button type="button" className="boton" disabled={vacio || estado === 'creando'} onClick={() => alDescargar(cerrar)}>
                {estado === 'creando' ? `Creando ${nombre}…` : `Descargar ${nombre}`}
              </button>
            </div>
          </div>
          {ancha && (vacio ? <p className="exportar__vista">Elige al menos una sección.</p> : <VistaPrevia formato={formato} {...contenido} />)}
        </>
      )}
    </Dialogo>
  );
}

export default Exportar;
