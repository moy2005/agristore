// Las hojas del reporte en Excel: tablas con filtros, totales con fórmulas y gráficas que se pueden editar

import { conMayuscula, DIAS, enPeriodo, formatoCorto, mesCorto, mesLargo, numero, pesos, rangoDeFechas } from '../reportes/textos';
import { letra, pixeles } from './libro';

const C = { bosque: '#0f3d2a', accion: '#1c7c3f', hoja: '#5fb52e', lima: '#c9ec7a', rocio: '#e3efe6', niebla: '#f3f7f1', tinta: '#12291d', gris: '#46594e', aviso: '#8a4a12' };
const PESOS = '"$"#,##0';
const PESOS_CORTOS = '[<1000]"$"#,##0;"$"#,##0.0,"k"';
const ENTERO = '#,##0';
const CAMBIO = '+0%;-0%;0%';
const FECHA = 'dd/mm/yyyy';
const SERIES = ['#0f4a2d', '#a9d94f', '#4ea62f'];
const PRIMERA = 7; // donde empieza el contenido, debajo del encabezado verde
export const MAX_FOTOS = 150;
const ALTO_FILA = 20; // pixeles de una fila sin medida propia

const sumar = (lista) => lista.reduce((a, b) => a + b, 0);
const en = (hoja, ref) => `'${hoja}'!${ref}`;
const fija = (ref) => ref.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');

// Los días de Excel se cuentan desde el 30 de diciembre de 1899
const fechaDeExcel = (fecha) => {
  const [dia, mes, anio] = formatoCorto(fecha).split('/').map(Number);
  return (Date.UTC(anio, mes - 1, dia) - Date.UTC(1899, 11, 30)) / 86_400_000;
};

function hojaNueva({ nombre, titulo, texto, anchos, color = C.accion, vertical = false, unaPagina = false, pie, logo }) {
  const hoja = { nombre, color, vertical, unaPagina, pie, anchos: [3, ...anchos, 3], filas: {}, unidas: [], tablas: [], reglas: [], graficas: [], imagenes: [] };
  const poner = (fila, columna, celda) => {
    hoja.filas[fila] ??= {};
    hoja.filas[fila].celdas ??= {};
    hoja.filas[fila].celdas[columna] = celda;
  };
  const alto = (fila, puntos) => {
    hoja.filas[fila] = { ...hoja.filas[fila], alto: puntos };
  };
  [14, 30, 20, 14].forEach((puntos, i) => {
    alto(i + 1, puntos);
    hoja.anchos.forEach((_, c) => poner(i + 1, c + 1, { e: { fondo: C.bosque } }));
  });
  alto(5, 18);
  poner(2, 2, { v: titulo, e: { t: 22, negrita: true, color: '#ffffff', fondo: C.bosque, sangria: 8 } });
  poner(3, 2, { v: texto, e: { t: 12, color: '#dcebdf', fondo: C.bosque, sangria: 8 } });
  hoja.imagenes.push({ datos: logo, fila: 2, columna: 2, lado: 58, corrido: [4, 0], descripcion: 'AgriStore' });
  return { hoja, poner, alto };
}

const anchoUtil = (hoja) => sumar(hoja.anchos.slice(1, -1).map(pixeles));

/**
 * Tabla con filtros y, si se pide, su fila de totales.
 * - columnas: [{ titulo, formato, valor(fila), formula(renglón, i), total: { v, f(desde, hasta) }, negrita }]
 */
function ponerTabla({ hoja, poner, alto }, { nombre, fila = PRIMERA, columna = 2, columnas, filas, altoFila = 22, principal = true }) {
  const primera = fila + 1;
  const ultima = fila + filas.length;
  const lado = (c) => ({ lado: c.formato ? 'derecha' : 'izquierda', sangria: c.formato ? 1 : 0 });
  alto(fila, 36);
  columnas.forEach((c, j) => {
    poner(fila, columna + j, { v: c.titulo, e: { negrita: true, color: '#ffffff', fondo: C.accion, ajusta: true, lado: c.formato ? 'derecha' : 'izquierda', sangria: c.formato ? 2 : 0 } });
    filas.forEach((dato, i) => {
      poner(primera + i, columna + j, { v: c.valor(dato, i), f: c.formula?.(primera + i, i), e: { negrita: c.negrita ?? j === 0, linea: 'fina', formato: c.formato, ...lado(c) } });
    });
  });
  filas.forEach((_, i) => alto(primera + i, altoFila));
  hoja.tablas.push({ nombre, ref: `${letra(columna)}${fila}:${letra(columna + columnas.length - 1)}${ultima}`, columnas: columnas.map((c) => c.titulo) });
  const conTotal = columnas.some((c) => c.total);
  if (conTotal) {
    alto(ultima + 1, 28);
    columnas.forEach((c, j) => {
      const { v, f } = c.total ?? {};
      poner(ultima + 1, columna + j, { v, f: f?.(primera, ultima), e: { t: 13, negrita: true, color: C.bosque, fondo: C.rocio, linea: 'arriba', formato: c.formato, ...lado(c) } });
    });
  }
  if (principal) {
    hoja.congelar = `${letra(columna + 1 + (columnas[0].titulo === 'Foto' ? 1 : 0))}${primera}`;
    hoja.repetir = fila;
  }
  return { primera, ultima, total: ultima + 1, fin: ultima + (conTotal ? 1 : 0), col: (j) => `${letra(columna + j)}${primera}:${letra(columna + j)}${ultima}` };
}

const subtitulo = ({ poner, alto }, fila, texto) => {
  alto(fila, 24);
  poner(fila, 2, { v: texto, e: { t: 16, negrita: true, color: C.bosque } });
};

// Lugar de la gráfica: debajo de la tabla o, si solo se pidió la gráfica, arriba y la tabla como su respaldo
const acomodar = (soloGrafica, altoGrafica) => ({ filaTabla: soloGrafica ? PRIMERA + Math.ceil(altoGrafica / ALTO_FILA) + 3 : PRIMERA });

const cerrar = ({ hoja }, ultima) => {
  hoja.area = `A1:${letra(hoja.anchos.length)}${ultima}`;
  return hoja;
};

const nombreDeMes = (periodo) => (m) => `${conMayuscula(mesLargo(m.mes))}${periodo.clave === '12m' ? ` ${m.mes.slice(0, 4)}` : ''}`;
const suma = (j, columna = 2) => (a, b) => `SUM(${letra(columna + j)}${a}:${letra(columna + j)}${b})`;

const columnasPorMes = (nombre, meses, { primera, ultima }, periodo, mejor) => ({
  tipo: 'columnas',
  mejor,
  formato: PESOS,
  formatoCorto: PESOS_CORTOS,
  descripcion: 'Ingresos de cada mes',
  nombres: { ref: en(nombre, fija(`B${primera}:B${ultima}`)), valores: meses.map(nombreDeMes(periodo)) },
  series: [{ nombre: 'Ingresos', titulo: en(nombre, fija(`C${primera - 1}`)), ref: en(nombre, fija(`C${primera}:C${ultima}`)), valores: meses.map((m) => m.ingresos), color: C.hoja }],
});

const MESES = 'Por mes';
const CATEGORIAS = 'Por categoría';

function porMes({ datos: { meses, totales, periodo }, analisis, partes, ...comun }) {
  const lugar = hojaNueva({ ...comun, nombre: MESES, titulo: 'Ingresos por mes', texto: 'Con envíos, sin pedidos cancelados', anchos: [20, 18, 16, 16, 16, 18, 20], vertical: true, unaPagina: true });
  const { hoja, poner } = lugar;
  const soloGrafica = !partes.includes('tabla');
  const altoGrafica = 380;
  const ultimo = meses.length - 1;
  const cambioDe = (i) => (i === 0 || (i === ultimo && periodo.enCurso) ? undefined : meses[i - 1].ingresos ? meses[i].ingresos / meses[i - 1].ingresos - 1 : '');
  const t = ponerTabla(lugar, {
    nombre: 'PorMes',
    fila: acomodar(soloGrafica, altoGrafica).filaTabla,
    filas: meses,
    columnas: [
      { titulo: 'Mes', valor: nombreDeMes(periodo), total: { v: 'Total' } },
      { titulo: 'Ingresos', formato: PESOS, valor: (m) => m.ingresos, total: { v: totales.ingresos, f: suma(1) } },
      { titulo: 'Pedidos', formato: ENTERO, valor: (m) => m.pedidos, total: { v: totales.pedidos, f: suma(2) } },
      { titulo: 'Artículos', formato: ENTERO, valor: (m) => m.articulos, total: { v: totales.articulos, f: suma(3) } },
      { titulo: 'Envíos', formato: PESOS, valor: (m) => m.envios, total: { v: totales.envios, f: suma(4) } },
      {
        titulo: 'Compra promedio',
        formato: PESOS,
        valor: (m) => (m.pedidos ? m.ingresos / m.pedidos : 0),
        formula: (r) => `IF(D${r}=0,0,C${r}/D${r})`,
        total: { v: totales.promedio, f: (_, b) => `IF(D${b + 1}=0,0,C${b + 1}/D${b + 1})` },
      },
      { titulo: 'Contra el mes anterior', formato: CAMBIO, valor: (_, i) => cambioDe(i), formula: (r, i) => (cambioDe(i) === undefined ? undefined : `IF(C${r - 1}=0,"",C${r}/C${r - 1}-1)`) },
    ],
  });
  hoja.reglas.push({ ref: t.col(6), tipo: 'menor', valor: 0, color: '#8a2513' }, { ref: t.col(6), tipo: 'mayor', valor: 0, color: C.accion });
  if (partes.includes('grafica')) hoja.reglas.push({ ref: t.col(1), tipo: 'barra' });
  let fin = t.fin;
  if (periodo.enCurso) {
    fin += 1;
    poner(fin, 2, { v: `${conMayuscula(mesLargo(meses[ultimo].mes))} no ha terminado, por eso no se compara con el mes anterior.`, e: { t: 11, color: C.gris } });
  }
  if (partes.includes('grafica')) {
    const fila = soloGrafica ? PRIMERA : fin + 2;
    hoja.graficas.push({ ...columnasPorMes(MESES, meses, t, periodo, analisis.mejorMes), fila, ancho: anchoUtil(hoja), alto: altoGrafica });
    if (!soloGrafica) fin = fila + Math.ceil(altoGrafica / ALTO_FILA);
  }
  return { ...t, hoja: cerrar(lugar, fin) };
}

function porCategoria({ datos: { meses, categorias, periodo }, partes, ...comun }) {
  const n = meses.length;
  const lugar = hojaNueva({ ...comun, nombre: CATEGORIAS, titulo: 'Ventas por mes y categoría', texto: `${conMayuscula(rangoDeFechas(periodo).replace(/^/, 'del '))}, sin envíos`, anchos: [25, ...meses.map(() => 11), 14], vertical: true, unaPagina: true });
  const { hoja } = lugar;
  const soloGrafica = !partes.includes('tabla');
  const altoGrafica = 560;
  const t = ponerTabla(lugar, {
    nombre: 'PorCategoria',
    fila: acomodar(soloGrafica, altoGrafica).filaTabla,
    filas: categorias,
    columnas: [
      { titulo: 'Categoría', valor: (c) => c.nombre, total: { v: 'Total' } },
      ...meses.map((m, i) => ({ titulo: conMayuscula(mesCorto(m.mes)), formato: PESOS, valor: (c) => c.meses[i], total: { v: sumar(categorias.map((c) => c.meses[i])), f: suma(i + 1) } })),
      { titulo: 'Total', formato: PESOS, negrita: true, valor: (c) => c.total, formula: (r) => `SUM(C${r}:${letra(n + 2)}${r})`, total: { v: sumar(categorias.map((c) => c.total)), f: suma(n + 1) } },
    ],
  });
  const ultimaCol = letra(n + 2);
  if (!soloGrafica) hoja.reglas.push({ ref: `C${t.primera}:${ultimaCol}${t.ultima}`, tipo: 'calor' });
  let fin = t.fin;
  if (partes.includes('grafica')) {
    const fila = soloGrafica ? PRIMERA : fin + 2;
    const tres = categorias.slice(0, 3);
    subtitulo(lugar, fila, tres.length === 3 ? 'Las tres categorías que más venden' : 'Mes por mes');
    hoja.graficas.push({
      tipo: n > 1 ? 'lineas' : 'columnas',
      fila: fila + 1,
      ancho: anchoUtil(hoja),
      alto: altoGrafica,
      formato: PESOS,
      descripcion: `Ventas de cada mes: ${tres.map((c) => c.nombre).join(', ')}`,
      nombres: { ref: en(CATEGORIAS, fija(`C${t.primera - 1}:${ultimaCol}${t.primera - 1}`)), valores: meses.map((m) => conMayuscula(mesCorto(m.mes))) },
      series: tres.map((c, i) => ({ nombre: c.nombre, titulo: en(CATEGORIAS, fija(`B${t.primera + i}`)), ref: en(CATEGORIAS, fija(`C${t.primera + i}:${ultimaCol}${t.primera + i}`)), valores: c.meses, color: SERIES[i] })),
    });
    if (!soloGrafica) fin = fila + 1 + Math.ceil(altoGrafica / ALTO_FILA);
  }
  return { ...t, hoja: cerrar(lugar, fin), columnaTotal: letra(n + 3) };
}

function cuandoCompran({ datos: { horario }, analisis: { franjas, mejorDia, mejorFranja }, ...comun }) {
  const nombre = 'Cuándo compran';
  const lugar = hojaNueva({ ...comun, nombre, titulo: nombre, texto: `El ${mejorDia.nombre} hay más pedidos. El mejor horario es de ${mejorFranja.nombre} h`, anchos: [24, 18, 8, 24, 18], vertical: true, unaPagina: true });
  const { hoja, poner } = lugar;
  const dias = DIAS.map((d, i) => ({ nombre: conMayuscula(d), pedidos: horario.dias[i] }));
  const horas = franjas.map((f) => ({ nombre: `${f.nombre} h`, pedidos: f.pedidos }));
  const altoGrafica = 240;
  const paso = altoGrafica / ALTO_FILA + 2;
  const fila = PRIMERA + paso * 2;
  const tablas = [
    ['PorDia', 'Día', dias, 2],
    ['PorHora', 'Horario', horas, 5],
  ].map(([id, titulo, filas, columna]) =>
    ponerTabla(lugar, {
      nombre: id,
      fila,
      columna,
      filas,
      principal: false,
      columnas: [
        { titulo, valor: (f) => f.nombre, total: { v: 'Total' } },
        { titulo: 'Pedidos', formato: ENTERO, valor: (f) => f.pedidos, total: { v: sumar(filas.map((f) => f.pedidos)), f: suma(1, columna) } },
      ],
    }),
  );
  [
    [dias, 'B', 'C', 'Pedidos por día'],
    [horas, 'E', 'F', 'Pedidos por horario'],
  ].forEach(([filas, a, b, descripcion], i) => {
    const { primera, ultima } = tablas[i];
    const valores = filas.map((f) => f.pedidos);
    subtitulo(lugar, PRIMERA + paso * i, descripcion);
    hoja.graficas.push({
      tipo: 'columnas',
      mejor: valores.indexOf(Math.max(...valores)),
      formato: ENTERO,
      descripcion,
      fila: PRIMERA + 1 + paso * i,
      ancho: anchoUtil(hoja),
      alto: altoGrafica,
      nombres: { ref: en(nombre, fija(`${a}${primera}:${a}${ultima}`)), valores: filas.map((f) => f.nombre) },
      series: [{ nombre: 'Pedidos', titulo: en(nombre, fija(`${b}${primera - 1}`)), ref: en(nombre, fija(`${b}${primera}:${b}${ultima}`)), valores, color: C.hoja }],
    });
  });
  const fin = Math.max(...tablas.map((t) => t.fin));
  poner(fin + 1, 2, { v: 'Hora del centro de México.', e: { t: 11, color: C.gris } });
  return { hoja: cerrar(lugar, fin + 1) };
}

function productos({ datos: { productos: todos, periodo, pocas }, analisis: { vendidos }, partes, fotos, ...comun }) {
  const nombre = 'Productos';
  const soloGrafica = !partes.includes('tabla');
  const filas = soloGrafica ? vendidos.slice(0, 12) : [...vendidos, ...todos.filter((p) => p.piezas === 0)];
  const lugar = hojaNueva({
    ...comun,
    nombre,
    titulo: soloGrafica ? 'Productos más vendidos' : 'Productos',
    texto: soloGrafica ? `Los que más ingresaron ${enPeriodo(periodo.clave)}` : 'Todos los productos, del que más ingresó al que menos',
    anchos: [9, 40, 25, 15, 13, 15, 18],
    vertical: true,
    unaPagina: soloGrafica,
  });
  const { hoja } = lugar;
  const altoGrafica = 520;
  const t = ponerTabla(lugar, {
    nombre: 'Productos',
    fila: acomodar(soloGrafica, altoGrafica).filaTabla,
    altoFila: 40,
    filas,
    columnas: [
      { titulo: 'Foto', valor: () => undefined, total: { v: 'Total' } },
      { titulo: 'Producto', negrita: true, valor: (p) => p.nombre },
      { titulo: 'Categoría', valor: (p) => p.categoria },
      { titulo: 'Precio promedio', formato: '"$"#,##0.00', valor: (p) => (p.piezas ? p.ingresos / p.piezas : ''), formula: (r) => `IF(F${r}=0,"",G${r}/F${r})` },
      { titulo: 'Piezas', formato: ENTERO, valor: (p) => p.piezas, total: { v: sumar(filas.map((p) => p.piezas)), f: suma(4) } },
      { titulo: 'Ingresos', formato: PESOS, valor: (p) => p.ingresos, total: { v: sumar(filas.map((p) => p.ingresos)), f: suma(5) } },
      { titulo: 'Existencias', formato: ENTERO, valor: (p) => p.existencias ?? 'Ya no se vende' },
    ],
  });
  filas.slice(0, MAX_FOTOS).forEach((p, i) => {
    if (fotos[p.imagen]) hoja.imagenes.push({ datos: fotos[p.imagen], fila: t.primera + i, columna: 2, lado: 46, corrido: [3, 3], descripcion: p.nombre });
  });
  if (partes.includes('grafica')) hoja.reglas.push({ ref: t.col(5), tipo: 'barra' });
  hoja.reglas.push({ ref: t.col(6), tipo: 'hasta', valor: pocas, color: C.aviso, negrita: true, fondo: '#fbefd9' });
  if (soloGrafica) {
    hoja.graficas.push({
      tipo: 'barras',
      fila: PRIMERA,
      ancho: anchoUtil(hoja),
      alto: altoGrafica,
      formato: PESOS,
      descripcion: 'Ingresos de los productos más vendidos',
      nombres: { ref: en(nombre, fija(`C${t.primera}:C${t.ultima}`)), valores: filas.map((p) => p.nombre) },
      series: [{ nombre: 'Ingresos', titulo: en(nombre, fija(`G${t.primera - 1}`)), ref: en(nombre, fija(`G${t.primera}:G${t.ultima}`)), valores: filas.map((p) => p.ingresos), color: C.hoja }],
    });
  }
  return { ...t, hoja: cerrar(lugar, t.fin) };
}

function clientes({ datos: { clientes: lista }, ...comun }) {
  const lugar = hojaNueva({ ...comun, nombre: 'Clientes', titulo: 'Clientes', texto: 'Quiénes compran más', anchos: [32, 17, 15, 18, 18], vertical: true });
  const total = sumar(lista.map((c) => c.total));
  const pedidos = sumar(lista.map((c) => c.pedidos));
  const t = ponerTabla(lugar, {
    nombre: 'Clientes',
    filas: lista,
    columnas: [
      { titulo: 'Cliente', valor: (c) => c.nombre, total: { v: 'Total' } },
      { titulo: 'Total', formato: PESOS, valor: (c) => c.total, total: { v: total, f: suma(1) } },
      { titulo: 'Pedidos', formato: ENTERO, valor: (c) => c.pedidos, total: { v: pedidos, f: suma(2) } },
      { titulo: 'Compra promedio', formato: PESOS, valor: (c) => c.total / c.pedidos, formula: (r) => `C${r}/D${r}`, total: { v: total / pedidos, f: (_, b) => `C${b + 1}/D${b + 1}` } },
      { titulo: 'Última compra', formato: FECHA, valor: (c) => fechaDeExcel(c.ultima) },
    ],
  });
  lugar.hoja.reglas.push({ ref: t.col(1), tipo: 'barra' });
  return { ...t, hoja: cerrar(lugar, t.fin) };
}

function inventario({ datos: { diasDeRitmo, pocas }, analisis, ...comun }) {
  const filas = analisis.inventario.todos;
  const lugar = hojaNueva({ ...comun, nombre: 'Inventario', titulo: 'Inventario', texto: `De menor a mayor existencia. «Días que alcanza» usa las ventas de los últimos ${diasDeRitmo} días`, anchos: [42, 25, 17, 18, 18], vertical: true });
  const t = ponerTabla(lugar, {
    nombre: 'Inventario',
    filas,
    columnas: [
      { titulo: 'Producto', valor: (p) => p.nombre },
      { titulo: 'Categoría', valor: (p) => p.categoria },
      { titulo: 'Existencias', formato: ENTERO, valor: (p) => p.existencias },
      { titulo: `Vendidas en ${diasDeRitmo} días`, formato: ENTERO, valor: (p) => p.recientes },
      { titulo: 'Días que alcanza', formato: ENTERO, valor: (p) => p.alcanza ?? 'Sin ventas', formula: (r) => `IF(E${r}=0,"Sin ventas",INT(D${r}/(E${r}/${diasDeRitmo})))` },
    ],
  });
  lugar.hoja.reglas.push({ ref: t.col(2), tipo: 'hasta', valor: pocas, color: C.aviso, negrita: true, fondo: '#fbefd9' });
  return { ...t, hoja: cerrar(lugar, t.fin) };
}

// Las cifras salen de las otras hojas con fórmulas; si la hoja no se pidió, van escritas
function resumen({ datos: { meses, totales, categorias, productos: todos, clientes: lista, periodo, pocas }, analisis, partes, otras, ...comun }) {
  const nombre = 'Resumen';
  const lugar = hojaNueva({
    ...comun,
    nombre,
    titulo: periodo.clave === '12m' ? 'Ventas de los últimos 12 meses' : `Ventas ${periodo.clave}`,
    texto: conMayuscula(rangoDeFechas(periodo).replace(/^/, 'del ')),
    anchos: Array(8).fill(17),
    color: C.lima,
    vertical: true,
    unaPagina: true,
  });
  const { hoja, poner, alto } = lugar;
  const { meses: m, categorias: c, clientes: k, inventario: v } = otras;
  let fila = PRIMERA;

  if (partes.includes('tabla')) {
    alto(7, 30);
    alto(8, 52);
    [
      ['Ingresos', totales.ingresos, 'C', PESOS],
      ['Pedidos', totales.pedidos, 'D', ENTERO],
      ['Compra promedio', totales.promedio, 'G', PESOS],
      ['Artículos', totales.articulos, 'E', ENTERO],
    ].forEach(([que, cuanto, columna, formato], i) => {
      const fondo = i ? C.niebla : C.lima;
      const col = 2 + i * 2;
      poner(7, col, { v: que, e: { t: 13, color: i ? C.gris : C.bosque, fondo, abajo: true, sangria: 1 } });
      poner(8, col, { v: cuanto, f: m && en(MESES, `${columna}${m.total}`), e: { t: 32, negrita: true, color: C.bosque, fondo, formato, sangria: 1 } });
      [7, 8].forEach((f) => {
        poner(f, col + 1, { e: { fondo } });
        hoja.unidas.push(`${letra(col)}${f}:${letra(col + 1)}${f}`);
      });
    });
    fila = 10;
  }

  let respaldo = null;
  if (partes.includes('grafica')) {
    subtitulo(lugar, fila, 'Ingresos por mes');
    const altoGrafica = 340;
    respaldo = { fila: fila + 1, alto: altoGrafica };
    fila += 2 + Math.ceil(altoGrafica / ALTO_FILA) + 1;
  }

  if (partes.includes('tabla')) {
    const mejor = meses[analisis.mejorMes];
    const regresaron = lista.filter((x) => x.pedidos > 1).length;
    const pocos = analisis.inventario.agotandose;
    const mayor = (hojaDe, nombres, valores) => `INDEX(${en(hojaDe, nombres)},MATCH(MAX(${en(hojaDe, valores)}),${en(hojaDe, valores)},0))&", con "&TEXT(MAX(${en(hojaDe, valores)}),"$#,##0")`;
    const colC = c && `${c.columnaTotal}${c.primera}:${c.columnaTotal}${c.ultima}`;
    subtitulo(lugar, fila, 'Lo más importante');
    [
      [`Mejor mes: ${nombreDeMes(periodo)(mejor)}, con ${pesos(mejor.ingresos)}`, m && `"Mejor mes: "&${mayor(MESES, m.col(0), m.col(1))}`],
      categorias[0] && [`Categoría que más vende: ${categorias[0].nombre}, con ${pesos(categorias[0].total)}`, c && `"Categoría que más vende: "&${mayor(CATEGORIAS, c.col(0), colC)}`],
      [`Clientes que volvieron a comprar: ${numero(k ? regresaron : totales.regresaron)} de ${numero(k ? lista.length : totales.clientes)}`, k && `"Clientes que volvieron a comprar: "&COUNTIF(${en('Clientes', k.col(2))},">1")&" de "&COUNTA(${en('Clientes', k.col(0))})`],
      todos.length > 0 && [`Productos con ${pocas} piezas o menos: ${numero(pocos)}`, v && `"Productos con ${pocas} piezas o menos: "&COUNTIF(${en('Inventario', v.col(2))},"<=${pocas}")`],
    ]
      .filter(Boolean)
      .forEach(([texto, f]) => {
        fila += 1;
        alto(fila, 23);
        poner(fila, 2, { v: texto, f: f || undefined, e: { t: 13 } });
      });
    fila += 2;
  }

  if (respaldo) {
    // Sin la hoja «Por mes», la gráfica necesita aquí sus datos
    let fuente = m && [MESES, m];
    if (!fuente) {
      const t = ponerTabla(lugar, {
        nombre: 'IngresosPorMes',
        fila,
        filas: meses,
        principal: false,
        columnas: [
          { titulo: 'Mes', valor: nombreDeMes(periodo) },
          { titulo: 'Ingresos', formato: PESOS, valor: (x) => x.ingresos },
        ],
      });
      fila = t.fin + 1;
      fuente = [nombre, t];
    }
    hoja.graficas.push({ ...columnasPorMes(fuente[0], meses, fuente[1], periodo, analisis.mejorMes), ...respaldo, ancho: anchoUtil(hoja) });
  }
  return { hoja: cerrar(lugar, fila - 1) };
}

// { titulo, hojas } listo para verse en pequeño o guardarse con `guardarLibro`
export function armarLibro({ datos, analisis, incluye, fotos, logo }) {
  const pie = `AgriStore, reporte de ventas, ${rangoDeFechas(datos.periodo)}`;
  const comun = (clave) => ({ datos, analisis, partes: incluye[clave], fotos, logo, pie });
  const hay = (clave) => incluye[clave].length > 0;
  const otras = {
    meses: hay('meses') && porMes(comun('meses')),
    horario: hay('horario') && cuandoCompran(comun('horario')),
    categorias: hay('categorias') && datos.categorias.length > 0 && porCategoria(comun('categorias')),
    productos: hay('productos') && productos(comun('productos')),
    clientes: hay('clientes') && datos.clientes.length > 0 && clientes(comun('clientes')),
    inventario: hay('inventario') && analisis.inventario.todos.length > 0 && inventario(comun('inventario')),
  };
  const partes = [hay('resumen') && resumen({ ...comun('resumen'), otras }), otras.meses, otras.categorias, otras.horario, otras.productos, otras.clientes, otras.inventario];
  return { titulo: `Reporte de ventas, ${rangoDeFechas(datos.periodo)}`, hojas: partes.filter(Boolean).map((p) => p.hoja) };
}
