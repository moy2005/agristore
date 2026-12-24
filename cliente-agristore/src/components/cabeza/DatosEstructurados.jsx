// Datos de la página en el formato de schema.org, que leen los buscadores (JSON-LD).
// Las funciones que los arman están en lib/datosEstructurados.js
function DatosEstructurados({ datos }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': datos }).replaceAll('<', '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export default DatosEstructurados;
