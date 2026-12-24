// Va escrito dentro del <head> del inicio publicado, y corre antes de pintar la página: si habrá
// entrada animada, tapa la portada para que no se vea y desaparezca. Las condiciones y las claves
// son las de Portada.jsx, escenaPortada.js y lib/movimiento.js.
try {
  const elegido = localStorage.getItem('agristore.sin-animaciones');
  const quieto = elegido === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : elegido === '1';
  if (!quieto && !history.state?.key && sessionStorage.getItem('agristore.entrada') !== '1') {
    const { dataset } = document.documentElement;
    dataset.entrada = '';
    // Con una red muy lenta se renuncia a la entrada y queda la portada
    setTimeout(() => {
      if (sessionStorage.getItem('agristore.entrada') === '1') return;
      sessionStorage.setItem('agristore.entrada', '1');
      delete dataset.entrada;
    }, 5000);
  }
} catch {
  // Sin almacenamiento no hay entrada
}
