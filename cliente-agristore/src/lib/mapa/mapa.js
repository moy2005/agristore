import { AttributionControl, Map, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import urlDelTrabajador from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { conColoresDeLaTienda } from './estilo';

setWorkerUrl(urlDelTrabajador);

// Calles de OpenStreetMap servidas por OpenFreeMap: gratis y sin clave
const ESTILO = 'https://tiles.openfreemap.org/styles/positron';

const TEXTOS = {
  'Map.Title': 'Mapa de la tienda',
  'Marker.Title': 'AgriStore',
  'AttributionControl.ToggleAttribution': 'Mostrar u ocultar los créditos del mapa',
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl y la rueda para acercar el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ y la rueda para acercar el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
};

const MARCADOR = `<svg width="80" height="112" viewBox="-40 -110 80 112" aria-hidden="true"><path d="M0 0C-9-20-38-40-38-70a38 38 0 0 1 76 0C38-40 9-20 0 0Z" fill="#0f3d2a"/><g transform="translate(-24 -96) scale(.75)"><path fill="#c9ec7a" d="M31 41C31 27 23 19 6 18C6 33 15 42 31 41Z"/><path fill="#fff" d="M33 33C33 19 41 10 58 9C58 25 49 34 33 33Z"/><path d="M32 58V34" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g></svg>`;

async function pedirEstilo() {
  const respuesta = await fetch(ESTILO);
  if (!respuesta.ok) throw new Error(`estilo ${respuesta.status}`);
  return conColoresDeLaTienda(await respuesta.json());
}

function dibujar(container, opciones) {
  const mapa = new Map({
    container,
    locale: TEXTOS,
    attributionControl: false,
    cooperativeGestures: true, // la rueda sigue desplazando la página
    dragRotate: false,
    pitchWithRotate: false,
    ...opciones,
  });
  mapa.touchZoomRotate.disableRotation();
  mapa.addControl(new AttributionControl({ compact: false }), 'bottom-right');
  mapa.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  return mapa;
}

function crearMarcador(opciones) {
  const element = document.createElement('div');
  element.className = 'marcador';
  element.innerHTML = MARCADOR;
  return new Marker({ element, anchor: 'bottom', ...opciones });
}

// El de la página Ubicación
export async function crearMapa(container, { latitud, longitud, vigente }) {
  const style = await pedirEstilo();
  if (!vigente()) return null;

  const punto = [longitud, latitud];
  const enCelular = () => window.innerWidth <= 700;
  // En pantallas anchas la ficha tapa la izquierda: el marcador se centra en lo que queda libre
  const libre = () => (enCelular() ? { top: 40, left: 0 } : { top: 60, left: 480 });

  const mapa = dibujar(container, { style, center: punto, zoom: enCelular() ? 15 : 15.6 });
  mapa.setPadding(libre());
  mapa.on('resize', () => mapa.jumpTo({ center: punto, padding: libre() }));

  crearMarcador().setLngLat(punto).addTo(mapa);
  return mapa;
}

const MEXICO = [-102.3, 23.8];
const PASO_TECLA = 12; // pixeles
const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// El de la administración: el marcador se arrastra, se mueve con las flechas o salta a donde se toca.
// Sin `punto` empieza con todo el país y el marcador aparece al tocar. `alMover` recibe { latitud, longitud }.
export async function crearMapaParaElegir(container, { punto, vigente, alMover }) {
  const style = await pedirEstilo();
  if (!vigente()) return null;

  const mapa = dibujar(container, { style, center: punto ? [punto.longitud, punto.latitud] : MEXICO, zoom: punto ? 15.6 : 3.7 });
  mapa.getCanvas().style.cursor = 'crosshair';
  const marcador = crearMarcador({ draggable: true });
  const element = marcador.getElement();
  element.tabIndex = 0;
  element.setAttribute('role', 'button');
  element.setAttribute('aria-label', 'Marcador de la tienda. Arrástralo o usa las flechas');

  const poner = (lngLat) => {
    marcador.setLngLat(lngLat).addTo(mapa);
  };
  const avisar = () => {
    const { lat, lng } = marcador.getLngLat().wrap();
    // Seis decimales son unos 10 cm
    alMover({ latitud: Number(lat.toFixed(6)), longitud: Number(lng.toFixed(6)) });
  };
  if (punto) poner([punto.longitud, punto.latitud]);

  marcador.on('dragend', avisar);
  mapa.on('click', ({ lngLat, originalEvent }) => {
    if (element.contains(originalEvent.target)) return;
    poner(lngLat);
    avisar();
  });
  element.addEventListener('keydown', (e) => {
    const [dx, dy] = FLECHAS[e.key] ?? [];
    if (dx === undefined) return;
    e.preventDefault();
    e.stopPropagation(); // que no se mueva también el mapa
    const { x, y } = mapa.project(marcador.getLngLat());
    poner(mapa.unproject([x + dx * PASO_TECLA, y + dy * PASO_TECLA]));
    avisar();
  });

  return {
    quitar: () => mapa.remove(),
    ir: ({ latitud, longitud }) => {
      mapa.flyTo({ center: [longitud, latitud], zoom: 16.5, essential: false });
      poner([longitud, latitud]);
      avisar();
    },
  };
}
