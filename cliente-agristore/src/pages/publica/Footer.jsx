import { FaFacebookF, FaHeart, FaInstagram, FaLinkedinIn, FaPaperPlane, FaTwitter } from 'react-icons/fa';
import React from "react";
import "./../../styles/footer.css";
import { Link } from "react-router-dom";
import { useCategories } from "../../context/CategoryContext"; // Importa el contexto de categorías

const Footer = () => {
  const { categories } = useCategories(); // Obtén las categorías desde el contexto

  return (
    <footer>
      <div className="footer-content">
        <div className="footer-column">
          <h3 className="h1-form">AgriStore</h3>
          <p className="txt">
            La tienda de referencia para todos los profesionales y aficionados
            de la agricultura, ofreciendo productos de alta calidad y
            asesoramiento experto desde 2010.
          </p>
          <div className="social-links">
            <a href="#">
              <FaFacebookF aria-hidden="true" />
            </a>
            <a href="#">
              <FaTwitter aria-hidden="true" />
            </a>
            <a href="#">
              <FaInstagram aria-hidden="true" />
            </a>
            <a href="#">
              <FaLinkedinIn aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="footer-column">
          <h3 className="h1-form">Enlaces Rapidos</h3>
          <ul className="footer-links txt">
            <li>
              <Link to="/" className="social-links">
                Inicio
              </Link>
            </li>
            <li>
              <Link to="/nosotros" className="social-links">
                Sobre Nosotros
              </Link>
            </li>
            <li>
              <Link to="/catalog" className="social-links">
                Productos
              </Link>
            </li>
            <li>
              <Link to="/contact" className="social-links">
                Contacto
              </Link>
            </li>
            <li>
              <Link to="/preguntas-frecuentes" className="social-links">
                Preguntas Frecuentes
              </Link>
            </li>
          </ul>
        </div>
        <div className="footer-column">
          <h3 className="h1-form">Productos</h3>
          <ul className="footer-links txt">
            {/* Mostrar las categorías dinámicas */}
            {categories.map((category) => (
              <li key={category._id}>
                <Link
                  to={`/catalog?category=${category._id}`} // Redirige al catálogo con la categoría seleccionada
                  className="social-links"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer-column">
          <h3 className="h1-form">Boletin</h3>
          <p className="txt">
            Suscríbete para recibir las últimas noticias, ofertas especiales y
            consejos de agricultura.
          </p>
          <form className="newsletter-form">
            <input type="email" placeholder="Tu email" required />
            <button type="submit">
              <FaPaperPlane aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
      <div className="copyright h1-form">
        <p>
          &copy; 2025 AgriStore. Todos los derechos reservados. Diseñado con{" "}
          <FaHeart style={{ color: "#15A421" }} aria-hidden="true" />
        </p>
      </div>
    </footer>
  );
};

export default Footer;