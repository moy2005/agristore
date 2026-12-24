import { useState } from 'react';
import { TONOS, TONOS_COMPARAR } from '../../lib/reportes/linea';
import { conMayuscula, mesCorto, mesLargo, mesMini, pesos, pesosCortos, plural } from '../../lib/reportes/textos';
import GraficaLinea from '../graficas/GraficaLinea.jsx';
import Segmento from '../ui/Segmento.jsx';
import TablaDeCategorias from './TablaDeCategorias.jsx';

const ANGOSTA = { alto: 400, margen: [40, 22, 56, 18], fondo: [8, -15], grueso: 7, punto: 5, letra: 14.5, sale: 14 };
const UNA = { ancha: { alto: 580 }, angosta: ANGOSTA };
// Al comparar, arriba queda lugar para el recuadro con las tres cifras
const VARIAS = { ancha: { alto: 580, arriba: 40, derecha: 170 }, angosta: { ...ANGOSTA, arriba: 92 } };
const VACIOS = [null, null, null];

const Muestra = ({ tono }) => <i className="muestra" style={{ background: TONOS[tono].medio }} />;

function VentasPorCategoria({ meses, categorias, analisis }) {
  const [vista, setVista] = useState('grafica');
  const [lugares, setLugares] = useState(VACIOS); // el lugar da el color: quitar una no cambia el de las demás
  const { mejorMes, notas } = analisis;

  // Al cambiar de periodo, una categoría que no vendió deja de compararse
  const elegidas = lugares.map((nombre, i) => ({ ...categorias.find((c) => c.nombre === nombre), tono: TONOS_COMPARAR[i] })).filter((c) => c.nombre);
  const comparando = elegidas.length > 0;
  const series = comparando
    ? elegidas.map((c) => ({ id: c.nombre, nombre: c.nombre, tono: c.tono, valores: c.meses }))
    : [{ id: 'todo', nombre: 'Todo junto', tono: 'verde', valores: meses.map((m) => m.ingresos) }];

  const alternar = (nombre) =>
    setLugares((antes) => {
      const vigentes = antes.map((n) => (categorias.some((c) => c.nombre === n) ? n : null));
      const suyo = vigentes.indexOf(nombre);
      const libre = suyo >= 0 ? suyo : vigentes.indexOf(null);
      return vigentes.map((n, i) => (i === libre ? (suyo >= 0 ? null : nombre) : n));
    });

  return (
    <section className="ventas-mes" aria-labelledby="ventas-mes">
      <div className="ventas-mes__cabeza">
        <div>
          <h2 id="ventas-mes">Ventas por mes y categoría</h2>
          <p>
            El mejor mes fue <b>{mesLargo(meses[mejorMes].mes)}</b>, con {pesos(meses[mejorMes].ingresos)}.{categorias.length > 1 && ' Elige hasta tres categorías para compararlas.'}
          </p>
        </div>
        <Segmento
          etiqueta="Cómo verlo"
          opciones={[
            ['grafica', 'Gráfica'],
            ['tabla', 'Tabla'],
          ]}
          valor={vista}
          alCambiar={setVista}
        />
      </div>
      {vista === 'grafica' ? (
        <GraficaLinea
          etiqueta={comparando ? `Ventas por mes de ${elegidas.map((c) => c.nombre).join(', ')}` : 'Ventas por mes'}
          columnas={meses.map(({ mes }) => ({ corto: mesCorto(mes), mini: mesMini(mes) }))}
          notas={notas}
          series={series}
          medidas={series.length > 1 ? VARIAS : UNA}
          formato={series.length > 1 ? undefined : pesosCortos}
          soloCifras={[mejorMes, meses.length - 1]}
          conNombres={series.length > 1}
          papel="#f3f7f1"
          inicial={mejorMes}
          leer={(i) => `${conMayuscula(mesLargo(meses[i].mes))}: ${comparando ? series.map((s) => `${s.nombre}, ${pesos(s.valores[i])}`).join('; ') : `${pesos(meses[i].ingresos)}, ${plural(meses[i].pedidos, 'pedido', 'pedidos')}`}`}
          globo={(i) => (
            <>
              {conMayuscula(mesLargo(meses[i].mes))}
              {comparando ? (
                series.map((s) => (
                  <span key={s.id}>
                    <Muestra tono={s.tono} />
                    {s.nombre}
                    <b>{pesos(s.valores[i])}</b>
                  </span>
                ))
              ) : (
                <>
                  <strong>{pesos(meses[i].ingresos)}</strong>
                  {plural(meses[i].pedidos, 'pedido', 'pedidos')}
                </>
              )}
            </>
          )}
        />
      ) : (
        <TablaDeCategorias meses={meses} categorias={categorias} elegidas={comparando ? elegidas : categorias.slice(0, 3)} />
      )}
      {categorias.length > 1 && (
        <div className="fichas" role="group" aria-label="Categorías">
          <button type="button" aria-pressed={!comparando} onClick={() => setLugares(VACIOS)}>
            Todo junto
          </button>
          {categorias.map(({ nombre }) => {
            const elegida = elegidas.find((c) => c.nombre === nombre);
            return (
              <button key={nombre} type="button" aria-pressed={Boolean(elegida)} disabled={!elegida && elegidas.length === 3} onClick={() => alternar(nombre)}>
                {elegida && <Muestra tono={elegida.tono} />}
                {nombre}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default VentasPorCategoria;
