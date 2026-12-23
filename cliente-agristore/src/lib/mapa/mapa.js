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

export async function crearMapa(container, { latitud, longitud, vigente }) {
  const respuesta = await fetch(ESTILO);
  if (!respuesta.ok) throw new Error(`estilo ${respuesta.status}`);
  const style = conColoresDeLaTienda(await respuesta.json());
  if (!vigente()) return null;

  const punto = [longitud, latitud];
  const enCelular = () => window.innerWidth <= 700;
  // En pantallas anchas la ficha tapa la izquierda: el marcador se centra en lo que queda libre
  const libre = () => (enCelular() ? { top: 40, left: 0 } : { top: 60, left: 480 });

  const mapa = new Map({
    container,
    style,
    center: punto,
    zoom: enCelular() ? 15 : 15.6,
    locale: TEXTOS,
    attributionControl: false,
    cooperativeGestures: true, // la rueda sigue desplazando la página
    dragRotate: false,
    pitchWithRotate: false,
  });
  mapa.touchZoomRotate.disableRotation();
  mapa.addControl(new AttributionControl({ compact: false }), 'bottom-right');
  mapa.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  mapa.setPadding(libre());
  mapa.on('resize', () => mapa.jumpTo({ center: punto, padding: libre() }));

  const element = document.createElement('div');
  element.className = 'ubicacion__marcador';
  element.innerHTML = MARCADOR;
  new Marker({ element, anchor: 'bottom' }).setLngLat(punto).addTo(mapa);
  return mapa;
}
