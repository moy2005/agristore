import { Link } from 'react-router-dom';
import Consultado from '../../components/info/Consultado.jsx';
import { useContenido } from '../../consultas/contenido';
import { useProductos } from '../../consultas/productos';
import { useCategorias } from '../../consultas/categorias';
import FotoViva from '../../lib/escena/FotoViva.jsx';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/nosotros.css';

// La foto mide el doble de ancho que de alto. En pantallas muy anchas baja para que las hojas
// no lleguen al texto; en las angostas crece para que se vean.
const encuadre = (W, H) => {
  if (W <= 700) return { an: 2.9, x: 0.47, borde: 1, fza: 0.7 };
  const an = Math.max(1.06, (1.32 * H) / W);
  return { an, y: Math.max(1.03, 0.47 + (0.26 * an * W) / H), borde: 1, fza: 0.62 };
};

function NosotrosPage() {
  const mision = useContenido('/misiones');
  const vision = useContenido('/visiones');
  const { data: catalogo } = useProductos({ page: 1, limit: 1 });
  const { categorias } = useCategorias();

  return (
    <>
      <section className="nosotros-portada">
        <FotoViva nombre="campo" encuadre={encuadre} />
        <div>
          <h1>
            Del insumo al control <br />
            de tu invernadero
          </h1>
          <p>En AgriStore compras lo que tu cultivo necesita y manejas el riego, la ventana y los ventiladores desde el celular.</p>
        </div>
      </section>

      <section className="nosotros-rumbo">
        {[
          ['Misión', mision],
          ['Visión', vision],
        ].map(([titulo, consulta]) =>
          consulta.data?.length === 0 ? null : (
            <div key={titulo}>
              <h2>{titulo}</h2>
              <Consultado consulta={consulta}>{(textos) => textos.map((t) => <p key={t._id}>{t.description}</p>)}</Consultado>
            </div>
          ),
        )}
      </section>

      <section className="nosotros-trabajo">
        <Foto
          src="/img/categorias/sustratos.webp"
          alt="Plántula en una maceta de barro junto a un bloque de fibra de coco"
          ancho={900}
          sizes="(max-width: 1000px) 100vw, 46vw"
          loading="lazy"
        />
        <div>
          <h2 className="titulo">Cómo trabajamos</h2>
          <dl>
            <div>
              <dt>Una sola marca</dt>
              <dd>
                {catalogo && categorias.length > 0
                  ? `Los ${catalogo.total} productos del catálogo son AgriStore, repartidos en ${categorias.length} categorías.`
                  : 'Todos los productos del catálogo son AgriStore.'}
              </dd>
            </div>
            <div>
              <dt>Ficha técnica a la vista</dt>
              <dd>Contenido, medidas y uso de cada producto, antes de comprar.</dd>
            </div>
            <div>
              <dt>Tienda y equipo conectados</dt>
              <dd>El kit que compras aquí se controla desde tu misma cuenta.</dd>
            </div>
          </dl>
          <Link to="/catalog" className="boton">
            Ver catálogo
          </Link>
        </div>
      </section>
    </>
  );
}

export default NosotrosPage;
