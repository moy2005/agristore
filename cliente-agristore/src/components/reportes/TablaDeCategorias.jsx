import { mesCorto, mesLargo, pesos } from '../../lib/reportes/textos';
import { tinte } from '../../lib/reportes/tinte';

const Cifra = ({ valor, maximo }) => <i style={tinte(valor, maximo)}>{pesos(valor)}</i>;

// Categorías por mes, más oscuro donde se vendió más. Sin lugar para 12 columnas, los meses van hacia abajo
// y solo se ven las categorías elegidas.
function TablaDeCategorias({ meses, categorias, elegidas }) {
  const maximo = Math.max(...categorias.flatMap((c) => c.meses));
  return (
    <>
      <table className="calor calor--ancha">
        <thead>
          <tr>
            <th scope="col">Categoría</th>
            {meses.map(({ mes }) => (
              <th key={mes} scope="col" abbr={mesLargo(mes)}>
                {mesCorto(mes)}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {categorias.map((c) => (
            <tr key={c.nombre}>
              <th scope="row">{c.nombre}</th>
              {c.meses.map((v, i) => (
                <td key={meses[i].mes}>
                  <Cifra valor={v} maximo={maximo} />
                </td>
              ))}
              <td>
                <b>{pesos(c.total)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="calor calor--angosta">
        <thead>
          <tr>
            <th scope="col">Mes</th>
            {elegidas.map((c) => (
              <th key={c.nombre} scope="col">
                {c.nombre}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {meses.map(({ mes }, i) => (
            <tr key={mes}>
              <th scope="row">{mesCorto(mes)}</th>
              {elegidas.map((c) => (
                <td key={c.nombre}>
                  <Cifra valor={c.meses[i]} maximo={maximo} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>Las categorías no incluyen envíos.</p>
    </>
  );
}

export default TablaDeCategorias;
