import { HOJA_DERECHA, HOJA_IZQUIERDA } from '../../components/marca/Logo.jsx';
import { prepararFotos } from './fotos';
import { armarLibro, MAX_FOTOS } from './hojas';
import { guardarLibro } from './libro';

let logo;
// El brote en PNG, como lo pide Excel, sobre el verde del encabezado
export function logoEnPng() {
  if (logo) return logo;
  const lienzo = Object.assign(document.createElement('canvas'), { width: 192, height: 192 });
  const c = lienzo.getContext('2d');
  c.scale(3, 3);
  c.fillStyle = '#c9ec7a';
  c.fill(new Path2D(HOJA_IZQUIERDA));
  c.fillStyle = '#ffffff';
  c.fill(new Path2D(HOJA_DERECHA));
  Object.assign(c, { strokeStyle: '#ffffff', lineWidth: 6, lineCap: 'round' });
  c.stroke(new Path2D('M32 58V34'));
  logo = lienzo.toDataURL('image/png');
  return logo;
}

export async function crearExcel({ datos, analisis, incluye }) {
  const fotos = incluye.productos.length ? await prepararFotos([...analisis.vendidos, ...datos.productos].slice(0, MAX_FOTOS + analisis.vendidos.length)) : {};
  return guardarLibro(armarLibro({ datos, analisis, incluye, fotos, logo: logoEnPng() }));
}
