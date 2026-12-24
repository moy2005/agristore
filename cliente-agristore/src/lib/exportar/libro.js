// Escribe un libro de Excel (.xlsx) a partir de hojas descritas con objetos sencillos:
// {
//   nombre, color, vertical, unaPagina, congelar: 'C8', repetir: 7, area: 'A1:I36',
//   anchos: [3, 18, …],                       ancho de cada columna, en letras
//   filas: { 7: { alto, celdas: { 2: { v, f, e } } } },   v: valor, f: fórmula, e: estilo
//   unidas: ['B7:C7'],
//   tabla: { nombre, ref, columnas },
//   reglas: [{ ref, tipo: 'barra' | 'calor' | 'menor' | 'mayor' | 'hasta', valor, color, fondo, negrita }],
//   imagenes: [{ datos, fila, columna, lado, corrido: [x, y] }],
//   graficas: [{ tipo: 'columnas' | 'barras' | 'lineas', fila, ancho, alto, mejor, nombres, series, formato }],
// }
// Estilo: { t, negrita, color, fondo, linea: 'fina' | 'arriba', lado, abajo, sangria, ajusta, formato }

import { strToU8, zip } from 'fflate';

export const FUENTE = 'Calibri';
const EMU = 9525; // por pixel
const NS = 'http://schemas.openxmlformats.org';
const REL = `${NS}/officeDocument/2006/relationships`;
const CABEZA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export const letra = (n) => (n > 26 ? letra(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
export const pixeles = (ancho) => Math.round(ancho * 7 + 5);

// XML no admite los caracteres de control, aunque vengan en un nombre
// eslint-disable-next-line no-control-regex
const PROHIBIDOS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;
const xml = (texto) =>
  String(texto)
    .replace(PROHIBIDOS, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const color = (hex) => `FF${hex.replace('#', '').toUpperCase()}`;
const rgb = (hex) => hex.replace('#', '').toUpperCase();

// Guarda cada cosa una vez y devuelve su lugar
const coleccion = (primeros = []) => {
  const lista = [...primeros];
  return {
    lista,
    lugar: (texto) => {
      const i = lista.indexOf(texto);
      return i >= 0 ? i : lista.push(texto) - 1;
    },
  };
};

const fuenteXml = ({ t = 12, negrita, color: c = '#12291d' }) => `<font>${negrita ? '<b/>' : ''}<sz val="${t}"/><color rgb="${color(c)}"/><name val="${FUENTE}"/><family val="2"/></font>`;
const rellenoXml = (fondo) => `<fill><patternFill patternType="solid"><fgColor rgb="${color(fondo)}"/><bgColor indexed="64"/></patternFill></fill>`;
const LINEAS = {
  fina: '<border><left/><right/><top/><bottom style="thin"><color rgb="FFCFDFD3"/></bottom><diagonal/></border>',
  arriba: '<border><left/><right/><top style="medium"><color rgb="FF0F3D2A"/></top><bottom/><diagonal/></border>',
};

function crearEstilos() {
  const formatos = coleccion();
  const fuentes = coleccion([fuenteXml({ t: 11 })]);
  const rellenos = coleccion(['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']);
  const lineas = coleccion(['<border><left/><right/><top/><bottom/><diagonal/></border>']);
  const celdas = coleccion(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']);
  const reglas = coleccion();
  const lados = { izquierda: 'left', derecha: 'right', centro: 'center' };
  return {
    celda: (e = {}) => {
      const alinea = `<alignment horizontal="${lados[e.lado ?? 'izquierda']}" vertical="${e.abajo ? 'bottom' : 'center'}"${e.sangria ? ` indent="${e.sangria}"` : ''}${e.ajusta ? ' wrapText="1"' : ''}/>`;
      const ids = [e.formato ? 164 + formatos.lugar(e.formato) : 0, fuentes.lugar(fuenteXml(e)), e.fondo ? rellenos.lugar(rellenoXml(e.fondo)) : 0, e.linea ? lineas.lugar(LINEAS[e.linea]) : 0];
      return celdas.lugar(
        `<xf numFmtId="${ids[0]}" fontId="${ids[1]}" fillId="${ids[2]}" borderId="${ids[3]}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${alinea}</xf>`,
      );
    },
    regla: ({ color: c, negrita, fondo }) =>
      reglas.lugar(`<dxf><font>${negrita ? '<b/>' : ''}<color rgb="${color(c)}"/></font>${fondo ? `<fill><patternFill patternType="solid"><bgColor rgb="${color(fondo)}"/></patternFill></fill>` : ''}</dxf>`),
    xml: () => {
      const grupo = (nombre, { lista }) => (lista.length ? `<${nombre} count="${lista.length}">${lista.join('')}</${nombre}>` : '');
      return `${CABEZA}<styleSheet xmlns="${NS}/spreadsheetml/2006/main">${
        formatos.lista.length ? `<numFmts count="${formatos.lista.length}">${formatos.lista.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(f)}"/>`).join('')}</numFmts>` : ''
      }${grupo('fonts', fuentes)}${grupo('fills', rellenos)}${grupo('borders', lineas)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${grupo('cellXfs', celdas)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${grupo('dxfs', reglas)}</styleSheet>`;
    },
  };
}

const celdaXml = (lugar, { v, f, e }, estilos) => {
  const s = ` s="${estilos.celda(e)}"`;
  const formula = f ? `<f>${xml(f)}</f>` : '';
  if (v === undefined || v === null) return `<c r="${lugar}"${s}/>`;
  if (typeof v === 'number') return `<c r="${lugar}"${s}>${formula}<v>${v}</v></c>`;
  // Un texto se guarda como texto: aunque empiece con «=», Excel no lo toma por fórmula
  if (f) return `<c r="${lugar}"${s} t="str">${formula}<v>${xml(v)}</v></c>`;
  return `<c r="${lugar}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
};

const COMPARA = { menor: 'lessThan', mayor: 'greaterThan', hasta: 'lessThanOrEqual' };
const reglaXml = (regla, i, estilos) => {
  const { ref, tipo, valor } = regla;
  const dentro = {
    barra: () => `<cfRule type="dataBar" priority="${i}"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FFA8D596"/></dataBar></cfRule>`,
    calor: () =>
      `<cfRule type="colorScale" priority="${i}"><colorScale><cfvo type="num" val="0"/><cfvo type="percentile" val="75"/><cfvo type="max"/><color rgb="FFFFFFFF"/><color rgb="FFA8D596"/><color rgb="FF3E9A45"/></colorScale></cfRule>`,
  };
  const compara = () => `<cfRule type="cellIs" dxfId="${estilos.regla(regla)}" priority="${i}" operator="${COMPARA[tipo]}"><formula>${valor}</formula></cfRule>`;
  return `<conditionalFormatting sqref="${ref}">${(dentro[tipo] ?? compara)()}</conditionalFormatting>`;
};

function hojaXml(hoja, estilos, partes) {
  const filas = Object.entries(hoja.filas)
    .sort(([a], [b]) => a - b)
    .map(([n, { alto, celdas = {} }]) => {
      const dentro = Object.entries(celdas)
        .sort(([a], [b]) => a - b)
        .map(([c, celda]) => celdaXml(`${letra(Number(c))}${n}`, celda, estilos))
        .join('');
      return `<row r="${n}"${alto ? ` ht="${alto}" customHeight="1"` : ''}>${dentro}</row>`;
    });
  const [, columna, fila] = hoja.congelar?.match(/^([A-Z]+)(\d+)$/) ?? [];
  const panel = hoja.congelar
    ? `<pane xSplit="${columna.charCodeAt(0) - 65}" ySplit="${fila - 1}" topLeftCell="${hoja.congelar}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="${hoja.congelar}" sqref="${hoja.congelar}"/>`
    : '';
  return [
    `${CABEZA}<worksheet xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}">`,
    `<sheetPr><tabColor rgb="${color(hoja.color)}"/><pageSetUpPr fitToPage="1"/></sheetPr>`,
    `<sheetViews><sheetView showGridLines="0"${hoja.primera ? ' tabSelected="1"' : ''} workbookViewId="0">${panel}</sheetView></sheetViews>`,
    '<sheetFormatPr defaultRowHeight="15"/>',
    `<cols>${hoja.anchos.map((ancho, i) => `<col min="${i + 1}" max="${i + 1}" width="${ancho}" customWidth="1"/>`).join('')}</cols>`,
    `<sheetData>${filas.join('')}</sheetData>`,
    hoja.unidas?.length ? `<mergeCells count="${hoja.unidas.length}">${hoja.unidas.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>` : '',
    ...(hoja.reglas ?? []).map((regla, i) => reglaXml(regla, i + 1, estilos)),
    '<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.6" header="0.3" footer="0.3"/>',
    `<pageSetup paperSize="1" orientation="${hoja.vertical ? 'portrait' : 'landscape'}" fitToWidth="1" fitToHeight="${hoja.unaPagina ? 1 : 0}"/>`,
    `<headerFooter><oddFooter>&amp;L${xml(hoja.pie.replaceAll('&', '&&'))}&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter>`,
    partes.dibujo ? `<drawing r:id="${partes.dibujo}"/>` : '',
    partes.tablas.length ? `<tableParts count="${partes.tablas.length}">${partes.tablas.map((id) => `<tablePart r:id="${id}"/>`).join('')}</tableParts>` : '',
    '</worksheet>',
  ].join('');
}

const tablaXml = ({ nombre, ref, columnas }, id) =>
  `${CABEZA}<table xmlns="${NS}/spreadsheetml/2006/main" id="${id}" name="${nombre}" displayName="${nombre}" ref="${ref}" totalsRowShown="0"><autoFilter ref="${ref}"/><tableColumns count="${columnas.length}">${columnas
    .map((c, i) => `<tableColumn id="${i + 1}" name="${xml(c)}"/>`)
    .join('')}</tableColumns><tableStyleInfo showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/></table>`;

const letraDeGrafica = (t, { negrita = false, c = '#46594e' } = {}) =>
  `<c:txPr><a:bodyPr/><a:p><a:pPr><a:defRPr sz="${t * 100}" b="${negrita ? 1 : 0}"><a:solidFill><a:srgbClr val="${rgb(c)}"/></a:solidFill><a:latin typeface="${FUENTE}"/></a:defRPr></a:pPr><a:endParaRPr lang="es-MX"/></a:p></c:txPr>`;
const SIN_LINEA = '<a:ln><a:noFill/></a:ln>';
const pintado = (c) => `<c:spPr><a:solidFill><a:srgbClr val="${rgb(c)}"/></a:solidFill>${SIN_LINEA}</c:spPr>`;

// Las cifras van copiadas en la gráfica para que se vea también donde no se recalcula, como el correo
const puntosXml = (valores) => `<c:ptCount val="${valores.length}"/>${valores.map((v, i) => `<c:pt idx="${i}"><c:v>${xml(v)}</c:v></c:pt>`).join('')}`;

export function graficaXml({ tipo, nombres, series, mejor, formato, formatoCorto = formato }) {
  const lineas = tipo === 'lineas';
  const acostada = tipo === 'barras';
  const varias = series.length > 1;
  const cifras = `<c:dLbls><c:numFmt formatCode="${xml(formatoCorto)}" sourceLinked="0"/><c:spPr><a:noFill/>${SIN_LINEA}</c:spPr>${letraDeGrafica(11, { negrita: true, c: '#12291d' })}<c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`;
  const serie = (s, i) =>
    [
      `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:strRef><c:f>${xml(s.titulo)}</c:f><c:strCache>${puntosXml([s.nombre])}</c:strCache></c:strRef></c:tx>`,
      pintado(s.color),
      lineas ? '' : '<c:invertIfNegative val="0"/>',
      mejor === undefined || varias ? '' : `<c:dPt><c:idx val="${mejor}"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/>${pintado('#1c7c3f')}</c:dPt>`,
      lineas || varias ? '' : cifras,
      `<c:cat><c:strRef><c:f>${xml(nombres.ref)}</c:f><c:strCache>${puntosXml(nombres.valores)}</c:strCache></c:strRef></c:cat>`,
      `<c:val><c:numRef><c:f>${xml(s.ref)}</c:f><c:numCache><c:formatCode>General</c:formatCode>${puntosXml(s.valores)}</c:numCache></c:numRef></c:val>`,
      lineas ? '<c:smooth val="0"/>' : '',
      '</c:ser>',
    ].join('');
  const eje = (cual, id, cruza, dentro, { lugar, oculto = false, alreves = false }) =>
    `<c:${cual}><c:axId val="${id}"/><c:scaling><c:orientation val="${alreves ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="${oculto ? 1 : 0}"/><c:axPos val="${lugar}"/>${dentro}<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:solidFill><a:srgbClr val="CFDFD3"/></a:solidFill></a:ln></c:spPr>${letraDeGrafica(11)}<c:crossAx val="${cruza}"/><c:crosses val="autoZero"/></c:${cual}>`;
  const guias = '<c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="E2EBE4"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
  const cuerpo = lineas
    ? `<c:line3DChart><c:grouping val="standard"/><c:varyColors val="0"/>${series.map(serie).join('')}<c:axId val="1"/><c:axId val="2"/><c:axId val="3"/></c:line3DChart>`
    : `<c:barChart><c:barDir val="${acostada ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series.map(serie).join('')}<c:gapWidth val="${acostada ? 45 : 38}"/><c:axId val="1"/><c:axId val="2"/></c:barChart>`;
  return [
    `${CABEZA}<c:chartSpace xmlns:c="${NS}/drawingml/2006/chart" xmlns:a="${NS}/drawingml/2006/main" xmlns:r="${REL}"><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/>`,
    lineas ? '<c:view3D><c:rotX val="16"/><c:hPercent val="42"/><c:rotY val="8"/><c:depthPercent val="70"/><c:rAngAx val="1"/></c:view3D>' : '',
    `<c:plotArea><c:layout/>${cuerpo}`,
    eje('catAx', 1, 2, '<c:numFmt formatCode="General" sourceLinked="0"/>', { lugar: acostada ? 'l' : 'b', alreves: acostada }),
    eje('valAx', 2, 1, `${lineas || varias ? guias : ''}<c:numFmt formatCode="${xml(formato)}" sourceLinked="0"/>`, { lugar: acostada ? 't' : 'l', oculto: !lineas && !varias }),
    lineas ? eje('serAx', 3, 1, '', { lugar: 'b', oculto: true }) : '',
    '</c:plotArea>',
    varias || lineas ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${letraDeGrafica(13, { negrita: true, c: '#12291d' })}</c:legend>` : '',
    `<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:noFill/>${SIN_LINEA}</c:spPr></c:chartSpace>`,
  ].join('');
}

const anclaXml = ({ fila, columna = 2, corrido = [0, 0], ancho, alto }, dentro) =>
  `<xdr:oneCellAnchor><xdr:from><xdr:col>${columna - 1}</xdr:col><xdr:colOff>${corrido[0] * EMU}</xdr:colOff><xdr:row>${fila - 1}</xdr:row><xdr:rowOff>${corrido[1] * EMU}</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round(ancho * EMU)}" cy="${Math.round(alto * EMU)}"/>${dentro}<xdr:clientData/></xdr:oneCellAnchor>`;
const imagenXml = (id, rel, { lado, descripcion = '' }) =>
  `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="Imagen ${id}" descr="${xml(descripcion)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${lado * EMU}" cy="${lado * EMU}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>`;
const marcoXml = (id, rel, { descripcion = '' }) =>
  `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${id}" name="Gráfica ${id}" descr="${xml(descripcion)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${NS}/drawingml/2006/chart"><c:chart xmlns:c="${NS}/drawingml/2006/chart" r:id="${rel}"/></a:graphicData></a:graphic></xdr:graphicFrame>`;

const relaciones = () => {
  const lista = [];
  return {
    lista,
    agregar: (tipo, destino) => {
      const id = `rId${lista.length + 1}`;
      lista.push(`<Relationship Id="${id}" Type="${tipo.startsWith('http') ? tipo : `${REL}/${tipo}`}" Target="${destino}"/>`);
      return id;
    },
    xml: () => `${CABEZA}<Relationships xmlns="${NS}/package/2006/relationships">${lista.join('')}</Relationships>`,
  };
};

const deDataUrl = (url) => Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
const cita = (nombre) => `'${nombre.replaceAll("'", "''")}'`;

export function armarArchivos({ titulo, hojas }) {
  const archivos = {};
  const poner = (ruta, contenido) => {
    archivos[ruta] = typeof contenido === 'string' ? strToU8(contenido) : contenido;
  };
  const tipos = [];
  const tipo = (ruta, cual) => tipos.push(`<Override PartName="/${ruta}" ContentType="application/vnd.openxmlformats-officedocument.${cual}+xml"/>`);
  const estilos = crearEstilos();
  const libro = relaciones();
  const imagenes = coleccion();
  let tablas = 0;
  let graficas = 0;

  hojas.forEach((hoja, i) => {
    const rels = relaciones();
    const partes = { tablas: [] };
    if (hoja.imagenes?.length || hoja.graficas?.length) {
      const dibujo = relaciones();
      const piezas = [];
      const usadas = new Map();
      (hoja.imagenes ?? []).forEach((imagen) => {
        const png = imagen.datos.startsWith('data:image/png');
        const n = imagenes.lugar(imagen.datos) + 1;
        const ruta = `media/imagen${n}.${png ? 'png' : 'jpeg'}`;
        poner(`xl/${ruta}`, deDataUrl(imagen.datos));
        if (!usadas.has(ruta)) usadas.set(ruta, dibujo.agregar('image', `../${ruta}`));
        piezas.push(anclaXml({ ...imagen, ancho: imagen.lado, alto: imagen.lado }, imagenXml(piezas.length + 2, usadas.get(ruta), imagen)));
      });
      (hoja.graficas ?? []).forEach((grafica) => {
        graficas += 1;
        const ruta = `charts/chart${graficas}.xml`;
        poner(`xl/${ruta}`, graficaXml(grafica));
        tipo(`xl/${ruta}`, 'drawingml.chart');
        piezas.push(anclaXml(grafica, marcoXml(piezas.length + 2, dibujo.agregar('chart', `../${ruta}`), grafica)));
      });
      const ruta = `drawings/drawing${i + 1}.xml`;
      poner(`xl/${ruta}`, `${CABEZA}<xdr:wsDr xmlns:xdr="${NS}/drawingml/2006/spreadsheetDrawing" xmlns:a="${NS}/drawingml/2006/main" xmlns:r="${REL}">${piezas.join('')}</xdr:wsDr>`);
      poner(`xl/drawings/_rels/drawing${i + 1}.xml.rels`, dibujo.xml());
      tipo(`xl/${ruta}`, 'drawing');
      partes.dibujo = rels.agregar('drawing', `../${ruta}`);
    }
    (hoja.tablas ?? []).forEach((tabla) => {
      tablas += 1;
      const ruta = `tables/table${tablas}.xml`;
      poner(`xl/${ruta}`, tablaXml(tabla, tablas));
      tipo(`xl/${ruta}`, 'spreadsheetml.table');
      partes.tablas.push(rels.agregar('table', `../${ruta}`));
    });
    const ruta = `worksheets/sheet${i + 1}.xml`;
    poner(`xl/${ruta}`, hojaXml({ ...hoja, primera: i === 0 }, estilos, partes));
    if (rels.lista.length) poner(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, rels.xml());
    tipo(`xl/${ruta}`, 'spreadsheetml.worksheet');
    libro.agregar('worksheet', ruta);
  });

  const absoluta = (ref) => ref.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');
  const nombres = hojas.flatMap(({ nombre, area, repetir }, i) => [
    `<definedName name="_xlnm.Print_Area" localSheetId="${i}">${xml(cita(nombre))}!${absoluta(area)}</definedName>`,
    ...(repetir ? [`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${xml(cita(nombre))}!$${repetir}:$${repetir}</definedName>`] : []),
  ]);
  poner(
    'xl/workbook.xml',
    `${CABEZA}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${hojas
      .map(({ nombre }, i) => `<sheet name="${xml(nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('')}</sheets><definedNames>${nombres.join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
  );
  tipo('xl/workbook.xml', 'spreadsheetml.sheet.main');
  libro.agregar('styles', 'styles.xml');
  poner('xl/_rels/workbook.xml.rels', libro.xml());
  poner('xl/styles.xml', estilos.xml());
  tipo('xl/styles.xml', 'spreadsheetml.styles');
  const ahora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  poner(
    'docProps/core.xml',
    `${CABEZA}<cp:coreProperties xmlns:cp="${NS}/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(titulo)}</dc:title><dc:creator>AgriStore</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${ahora}</dcterms:created></cp:coreProperties>`,
  );
  const raiz = relaciones();
  raiz.agregar('officeDocument', 'xl/workbook.xml');
  raiz.agregar(`${NS}/package/2006/relationships/metadata/core-properties`, 'docProps/core.xml');
  poner('_rels/.rels', raiz.xml());
  poner(
    '[Content_Types].xml',
    `${CABEZA}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${tipos.join('')}</Types>`,
  );
  return archivos;
}

export const guardarLibro = (libro) =>
  new Promise((resolver, rechazar) => {
    zip(armarArchivos(libro), { level: 6 }, (error, datos) => (error ? rechazar(error) : resolver(new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))));
  });
