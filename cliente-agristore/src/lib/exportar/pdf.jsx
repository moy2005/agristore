import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';
import { armarPaginas } from '../../components/exportar/paginas.jsx';
import { Pagina } from '../../components/exportar/piezas.jsx';
import { rangoDeFechas } from '../reportes/textos';
import { prepararFotos } from './fotos';
import { ALTO, ANCHO, POR_HOJA } from './medidas';

const LETRAS = [
  ['figtree-400.ttf', 'Figtree', 400],
  ['figtree-600.ttf', 'Figtree', 600],
  ['figtree-700.ttf', 'Figtree', 700],
  ['gabarito-700.ttf', 'Gabarito', 700],
];

const enBase64 = (blob) =>
  new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result.slice(lector.result.indexOf(',') + 1));
    lector.onerror = rechazar;
    lector.readAsDataURL(blob);
  });

const cargarLetra = async ([archivo]) => {
  const res = await fetch(`/fuentes/pdf/${archivo}`);
  if (!res.ok) throw new Error(`No se pudo cargar ${archivo}`);
  return enBase64(await res.blob());
};

// PDF con letras y trazos de verdad: se puede buscar, copiar e imprimir a cualquier tamaño
export async function crearPdf({ datos, analisis, incluye }) {
  const [letras, fotos] = await Promise.all([Promise.all(LETRAS.map(cargarLetra)), prepararFotos(incluye.productos.length ? analisis.vendidos.slice(0, POR_HOJA) : [])]);

  const pdf = new jsPDF({ unit: 'px', format: [ANCHO, ALTO], hotfixes: ['px_scaling'], compress: true });
  letras.forEach((letra, i) => {
    const [archivo, familia, peso] = LETRAS[i];
    pdf.addFileToVFS(archivo, letra);
    pdf.addFont(archivo, familia, 'normal', peso);
  });
  pdf.setProperties({ title: `AgriStore, reporte de ventas, ${rangoDeFechas(datos.periodo)}`, author: 'AgriStore', creator: 'AgriStore' });
  pdf.setLanguage('es-MX');

  // Las páginas se dibujan fuera de la vista: el convertidor necesita medirlas en el documento
  const taller = document.createElement('div');
  taller.style.cssText = 'position:fixed;left:-9999px;top:0;width:816px;visibility:hidden';
  taller.setAttribute('aria-hidden', 'true');
  document.body.append(taller);
  const raiz = createRoot(taller);
  try {
    flushSync(() => raiz.render(armarPaginas({ datos, analisis, incluye, fotos }).map((p) => <Pagina key={p.nombre}>{p.contenido}</Pagina>)));
    for (const [i, svg] of [...taller.querySelectorAll('svg')].entries()) {
      if (i > 0) pdf.addPage([ANCHO, ALTO]);
      await svg2pdf(svg, pdf, { x: 0, y: 0, width: ANCHO, height: ALTO });
    }
  } finally {
    raiz.unmount();
    taller.remove();
  }
  return pdf.output('blob');
}
