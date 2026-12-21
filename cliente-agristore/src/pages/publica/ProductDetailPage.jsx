/* eslint-disable react/prop-types -- los tipos de props llegan con TypeScript (fase 13) */
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FaStar, FaRegStar, FaStarHalfAlt, FaShoppingCart } from "react-icons/fa";
import { toast } from "react-toastify";
import { getProductRequest, addReviewRequest } from "../../api/products";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { formatoFecha, formatoPrecio, mensajeDeError } from "../../lib/formato";
import SelectorCantidad from "../../components/tienda/SelectorCantidad";
import "../../styles/product.css";
import "../../styles/tienda.css";

const Estrellas = ({ valor }) => (
  <span className="stars" aria-label={`${valor} de 5 estrellas`}>
    {[1, 2, 3, 4, 5].map((i) =>
      i <= Math.floor(valor) ? <FaStar key={i} className="star" aria-hidden="true" />
        : i === Math.floor(valor) + 1 && valor % 1 >= 0.5 ? <FaStarHalfAlt key={i} className="star" aria-hidden="true" />
        : <FaRegStar key={i} className="star" aria-hidden="true" />,
    )}
  </span>
);

const iniciales = (nombre = "") => nombre.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "C";

const ProductDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { agregar, items } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [estado, setEstado] = useState("cargando");
  const [imagen, setImagen] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [calificacion, setCalificacion] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    setEstado("cargando");
    getProductRequest(id)
      .then(({ data }) => {
        if (!activo) return;
        setProduct(data);
        setImagen(data.images?.[0] || "");
        setCantidad(1);
        setEstado("listo");
      })
      .catch(() => activo && setEstado("no-encontrado"));
    return () => { activo = false; };
  }, [id]);

  const miId = user?.id || user?._id;
  const miResena = product?.reviews?.find((r) => String(r.user) === String(miId));

  useEffect(() => {
    if (miResena) {
      setCalificacion(miResena.rating);
      setComentario(miResena.comment);
    }
  }, [miResena?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (estado === "cargando") return <main className="tienda-pagina"><p className="tienda-cargando">Cargando producto…</p></main>;
  if (estado === "no-encontrado") {
    return (
      <main className="tienda-pagina">
        <div className="tienda-vacio">
          <h1>Producto no encontrado</h1>
          <Link to="/catalog" className="tienda-boton">Ver catálogo</Link>
        </div>
      </main>
    );
  }

  const enCarrito = items.find((i) => i._id === product._id)?.quantity || 0;
  const disponible = Math.max(0, product.stock - enCarrito);

  const agregarAlCarrito = (irAlCarrito = false) => {
    const total = agregar(product, cantidad);
    if (total > enCarrito) {
      toast.success(`${product.name} agregado al carrito`);
      setCantidad(1);
    } else {
      toast.info("Ya tienes en el carrito todas las unidades disponibles");
    }
    if (irAlCarrito) navigate("/cart");
  };

  const enviarResena = async (e) => {
    e.preventDefault();
    if (calificacion === 0) return toast.warning("Elige una calificación de 1 a 5 estrellas");
    if (comentario.trim().length < 3) return toast.warning("Escribe un comentario un poco más descriptivo");
    setEnviando(true);
    try {
      const { data, status } = await addReviewRequest(id, { rating: calificacion, comment: comentario.trim() });
      setProduct(data);
      toast.success(status === 201 ? "¡Gracias por tu reseña!" : "Actualizamos tu reseña");
    } catch (error) {
      toast.error(mensajeDeError(error, "No se pudo guardar la reseña"));
    } finally {
      setEnviando(false);
    }
  };

  const textoStock = product.stock > 10 ? `En existencia (${product.stock} disponibles)`
    : product.stock > 0 ? `Pocas unidades disponibles (${product.stock})` : "Agotado";

  return (
    <div className="product-detail-container txt">
      <div className="product-detail-card">
        <div className="product-main-section">
          <div className="product-images-container">
            {imagen && <img src={imagen} alt={product.name} className="product-main-image" width="600" height="600" />}
            {product.images?.length > 1 && (
              <div className="product-image-gallery">
                {product.images.map((src, n) => (
                  <button key={src} type="button" className="tienda-miniatura" onClick={() => setImagen(src)} aria-label={`Ver imagen ${n + 1}`}>
                    <img src={src} alt="" className={`product-thumbnail ${imagen === src ? "active" : ""}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info">
            {product.category && (
              <Link to={`/catalog?category=${product.category._id}`} className="tienda-enlace">{product.category.name}</Link>
            )}
            <h1 className="product-title h1-form">{product.name}</h1>

            <div className="product-rating">
              <Estrellas valor={product.rating} />
              <span className="rating-count">
                {product.reviews.length} {product.reviews.length === 1 ? "reseña" : "reseñas"}
              </span>
            </div>

            <div className="product-price">{formatoPrecio(product.price)}</div>

            <div className="product-stock">
              <span className={`stock-indicator ${product.stock > 10 ? "in-stock" : product.stock > 0 ? "low-stock" : "out-of-stock"}`} />
              {textoStock}
            </div>

            <p className="product-description">{product.description}</p>

            {product.marca && <p className="tienda-nota">Marca: {product.marca.name}</p>}

            {product.stock > 0 && user?.role !== "admin" && (
              <div className="tienda-comprar">
                <SelectorCantidad valor={cantidad} max={disponible || 1} onChange={setCantidad} />
                <div className="button-group">
                  <button type="button" className="cart-button txt" disabled={disponible === 0} onClick={() => agregarAlCarrito(false)}>
                    <FaShoppingCart aria-hidden="true" /> Agregar al carrito
                  </button>
                  <button type="button" className="buy-button txt" onClick={() => (disponible === 0 ? navigate("/cart") : agregarAlCarrito(true))}>
                    Comprar ahora
                  </button>
                </div>
                {enCarrito > 0 && <p className="tienda-nota">Tienes {enCarrito} en el <Link to="/cart">carrito</Link>.</p>}
              </div>
            )}
          </div>
        </div>

        {product.ficha?.length > 0 && (
          <section className="tienda-ficha" aria-labelledby="ficha-titulo">
            <h2 id="ficha-titulo">Ficha técnica</h2>
            <dl>
              {product.ficha.map(({ etiqueta, valor }) => (
                <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>
              ))}
            </dl>
          </section>
        )}

        <div className="reviews-section">
          <h2 className="reviews-title">Reseñas de clientes</h2>
          <div className="reviews-list">
            {product.reviews.length > 0 ? (
              product.reviews.map((review) => (
                <div key={review._id} className="review-item">
                  <div className="review-header">
                    <div className="reviewer-info">
                      <span className="reviewer-avatar" aria-hidden="true">{iniciales(review.userName)}</span>
                      <span className="reviewer-name">{review.userName || "Cliente"}</span>
                    </div>
                    <span className="review-date">{formatoFecha(review.createdAt)}</span>
                  </div>
                  <div className="review-rating"><Estrellas valor={review.rating} /></div>
                  <p className="review-comment">{review.comment}</p>
                </div>
              ))
            ) : (
              <div className="no-reviews"><p>Este producto aún no tiene reseñas.</p></div>
            )}
          </div>

          <div className="write-review">
            <h3 className="write-review-title">{miResena ? "Tu reseña" : "Escribir una reseña"}</h3>
            {!user ? (
              <div className="login-prompt">
                <p className="resen-init">Inicia sesión para dejar una reseña.</p>
                <Link to="/login" state={{ from: location }} className="login-button">Iniciar sesión</Link>
              </div>
            ) : user.role === "admin" ? (
              <p className="tienda-nota">Las reseñas son solo para clientes.</p>
            ) : (
              <form className="review-form" onSubmit={enviarResena}>
                <fieldset className="rating-selection">
                  <legend>Tu calificación:</legend>
                  <div className="rating-input">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`rating-star ${calificacion >= n ? "active" : ""}`}
                        onClick={() => setCalificacion(n)}
                        aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
                        aria-pressed={calificacion === n}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="comment-field">
                  <label htmlFor="review-comment">Tu comentario:</label>
                  <textarea
                    id="review-comment"
                    className="comment-input"
                    placeholder="¿Qué te pareció el producto?"
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    required
                    minLength={3}
                    maxLength={1000}
                  />
                </div>
                <button type="submit" className="submit-review" disabled={enviando}>
                  {miResena ? "Actualizar reseña" : "Enviar reseña"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
