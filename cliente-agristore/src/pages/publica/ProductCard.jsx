/* eslint-disable react/prop-types -- los tipos de props llegan con TypeScript (fase 13) */
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useCart } from "../../context/CartContext";
import { formatoPrecio } from "../../lib/formato";
import {
  FaStar,
  FaStarHalf,
  FaRegStar,
  FaShoppingCart,
} from "react-icons/fa";

function ProductCard({ product }) {
  const { agregar, items } = useCart();
  if (!product) {
    return <div className="loading">Cargando...</div>;
  }

  const {
    _id,
    name,
    price,
    stock,
    images,
    category,
    rating = 0,
    reviews = [],
    discount = 0,
    isNew = false,
    isBestseller = false,
  } = product;
  const firstImage = images && images.length > 0 ? images[0] : "";
  const enCarrito = items.find((i) => i._id === _id)?.quantity || 0;

  const agregarAlCarrito = () => {
    const cantidad = agregar(product, 1);
    if (cantidad > enCarrito) toast.success(`${name} agregado al carrito`);
    else toast.info(`Ya tienes todas las unidades disponibles de ${name}`);
  };

  // Calcular precio original solo si hay descuento
  const hasDiscount = discount > 0;
  const originalPrice = hasDiscount ? price / (1 - discount / 100) : null;

  // Determinar tipo de badge basado en propiedades del producto
  let badgeType = null;
  let badgeText = "";

  if (isNew) {
    badgeType = "new";
    badgeText = "NUEVO";
  } else if (isBestseller) {
    badgeType = "bestseller";
    badgeText = "MÁS VENDIDO";
  } else if (stock > 0 && stock <= 5) {
    badgeType = "last-units";
    badgeText = "ÚLTIMAS UNIDADES";
  }

  // Renderizar estrellas para calificación
  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const halfStar = rating - fullStars >= 0.5;

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<FaStar key={i} />);
      } else if (i === fullStars + 1 && halfStar) {
        stars.push(<FaStarHalf key={i} />);
      } else {
        stars.push(<FaRegStar key={i} />);
      }
    }

    return stars;
  };

  return (
    <div className="product-card txt">
      {/* Badge para productos destacados (solo si hay badge) */}
      {badgeType && (
        <div className={`product-badge ${badgeType}`}>{badgeText}</div>
      )}

      {/* Contenedor de imagen con altura fija */}
      <div className="product-image-container">
        <Link to={`/products/${_id}`} className="">
          {firstImage && <img src={firstImage} alt={name} className="product-image" loading="lazy" width="300" height="300" />}
        </Link>
      </div>

      {/* Información del producto */}
      <div className="product-info">
        {/* Categoría */}
        {category && (
          <div className="product-category">{category.name || "Categoría"}</div>
        )}

        {/* Título */}
        <h2 className="product-title1">{name}</h2>

        {/* Calificación */}
        <div className="product-rating">
          <div className="rating-stars">{renderStars(rating)}</div>
          <span className="rating-count">({reviews?.length || 0})</span>
        </div>

        {/* Precio */}
        <div className="product-price-container">
          <span className="product-price">{formatoPrecio(price)}</span>
          {hasDiscount && (
            <>
              <span className="product-price-original">
                {formatoPrecio(originalPrice)}
              </span>
              <span className="product-discount">-{discount}%</span>
            </>
          )}
        </div>

        {/* Disponibilidad (stock bajo o agotado) */}
        {stock === 0 ? (
          <div className="product-stock low">Agotado</div>
        ) : stock <= 5 ? (
          <div className="product-stock low">¡Solo {stock} unidades!</div>
        ) : null}

        {/* Botones de acción */}
        <div className="product-actions">
          <Link to={`/products/${_id}`} className="view-more-btn">
            Ver detalles
          </Link>
          <button
            type="button"
            className="add-cart-btn"
            disabled={stock === 0}
            onClick={agregarAlCarrito}
            aria-label={stock === 0 ? `${name} agotado` : `Agregar ${name} al carrito`}
          >
            <FaShoppingCart aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
