// Texto del panel con formato sencillo: una línea "## " es un subtítulo, las que empiezan con
// "- " forman una lista y una línea en blanco separa párrafos. Nunca se inserta HTML.
const TIPO = (linea) => (linea.startsWith('## ') ? 'h3' : linea.startsWith('- ') ? 'ul' : linea ? 'p' : null);

function bloques(texto) {
  const lista = [];
  let anterior = null;
  for (const cruda of texto.split('\n')) {
    const linea = cruda.trim();
    const tipo = TIPO(linea);
    if (tipo) {
      const contenido = tipo === 'p' ? linea : linea.replace(/^(##|-) +/, '');
      if (tipo === anterior && tipo !== 'h3') lista.at(-1).lineas.push(contenido);
      else lista.push({ tipo, lineas: [contenido] });
    }
    anterior = tipo;
  }
  return lista;
}

function TextoConFormato({ children }) {
  return bloques(children).map(({ tipo, lineas }, i) => {
    if (tipo === 'h3') return <h3 key={i}>{lineas[0]}</h3>;
    if (tipo === 'p') return <p key={i}>{lineas.join(' ')}</p>;
    return (
      <ul key={i}>
        {lineas.map((l, j) => (
          <li key={j}>{l}</li>
        ))}
      </ul>
    );
  });
}

export default TextoConFormato;
