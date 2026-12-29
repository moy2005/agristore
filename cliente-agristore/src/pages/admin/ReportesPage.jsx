import { lazy, Suspense, useMemo, useState } from 'react';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Pestanas } from '../../components/admin/Filtros.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import Clientes from '../../components/reportes/Clientes.jsx';
import Inventario from '../../components/reportes/Inventario.jsx';
import Productos from '../../components/reportes/Productos.jsx';
import Ventas from '../../components/reportes/Ventas.jsx';
import Visitas from '../../components/reportes/Visitas.jsx';
import { useReporte } from '../../consultas/admin';
import { useFiltros } from '../../hooks/useFiltros';
import { analizar } from '../../lib/reportes/analisis';
import { enPeriodo, nombreDePeriodo } from '../../lib/reportes/textos';
import '../../estilos/reportes.css';

const Exportar = lazy(() => import('../../components/reportes/Exportar.jsx'));

const VISTAS = { productos: Productos, clientes: Clientes, inventario: Inventario, visitas: Visitas };
const SIN_VENTAS = [Inventario, Visitas]; // también dicen algo cuando no se ha vendido

function ReportesPage() {
  const { leer, poner } = useFiltros();
  const [exportando, setExportando] = useState(false);
  const periodo = leer('periodo');
  const ver = leer('ver', Object.keys(VISTAS));
  const consulta = useReporte(/^(20\d\d|12m)$/.test(periodo) ? periodo : undefined);
  const { data, isPlaceholderData } = consulta;
  const analisis = useMemo(() => data && analizar(data), [data]);
  const hayVentas = data?.totales.pedidos > 0;
  const Vista = VISTAS[ver] ?? Ventas;

  return (
    <div className="reporte">
      <Encabezado titulo="Reportes">
        {data && (
          <div className="reporte__acciones">
            <select className="campo con-flecha" aria-label="Periodo" value={periodo ?? data.periodo.clave} onChange={(e) => poner({ periodo: e.target.value })}>
              {[...data.anios, '12m'].map((clave) => (
                <option key={clave} value={clave}>
                  {nombreDePeriodo(clave)}
                </option>
              ))}
            </select>
            {hayVentas && (
              <button type="button" className="boton" onClick={() => setExportando(true)}>
                Exportar
              </button>
            )}
          </div>
        )}
      </Encabezado>
      <div className="filtros">
        <Pestanas
          param="ver"
          etiqueta="Reportes"
          opciones={[
            ['', 'Ventas'],
            ['productos', 'Productos'],
            ['clientes', 'Clientes'],
            ['inventario', 'Inventario'],
            ['visitas', 'Visitas'],
          ]}
        />
      </div>
      <Consultado consulta={consulta}>
        {(datos) => (
          <div className="reporte__vista" aria-busy={isPlaceholderData}>
            {hayVentas || SIN_VENTAS.includes(Vista) ? <Vista datos={datos} analisis={analisis} /> : <p className="consultado">No hay ventas {enPeriodo(datos.periodo.clave)}.</p>}
          </div>
        )}
      </Consultado>
      {exportando && (
        <Suspense fallback={null}>
          <Exportar datos={data} analisis={analisis} alCerrar={() => setExportando(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default ReportesPage;
