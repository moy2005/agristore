import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import '../../styles/login.css';
import Turnstile from '../../components/seguridad/Turnstile';

function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const { signin, errors: signinErrors, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [captchaToken, setCaptchaToken] = useState(null);
  const captchaRef = useRef(null);

  const onSubmit = handleSubmit(async (data) => {
    await signin(data, captchaToken);
    // El token ya se usó: se pide uno nuevo por si hay que reintentar
    captchaRef.current?.reset();
  });

  useEffect(() => {
    if (signinErrors.length > 0) {
      signinErrors.forEach(error => toast.error(error, { position: "top-right" }));
    }
  }, [signinErrors]);

  useEffect(() => {
    if (isAuthenticated && user) {
      toast.success("Inicio de sesión exitoso!", { position: "top-right" });
      const inicio = user.role === 'admin' ? '/admin' : '/cuenta';
      // Vuelve a la página protegida que se intentó abrir (p. ej. el pago), si es de su rol:
      // las de /admin son solo de administradores y las de /cuenta y /checkout, de clientes
      const destino = location.state?.from?.pathname;
      const esDeAdmin = destino?.startsWith('/admin');
      const esDeCliente = destino?.startsWith('/cuenta') || destino === '/checkout';
      const permitido =
        destino && destino !== '/login' && (user.role === 'admin' ? !esDeCliente : !esDeAdmin);
      if (permitido) {
        navigate(destino + (location.state.from.search || ''), { replace: true });
      } else {
        navigate(inicio, { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, location.state]);

  return (
    <div className="fondo">
      <div className="login-container">
        <div className="login-box">
          <h1 className="login-title h1-form">Iniciar Sesion</h1>
          <form className="login-form" onSubmit={onSubmit}>
            <label className="input-label txt">Correo electrónico:</label>
            <div className="input-group">
              <input
                type="email"
                {...register("email", { required: "El correo es requerido" })}
                className="input-field txt"
                placeholder="Correo electrónico"
              />
              {errors.email && <p className="error-message">{errors.email.message}</p>}
            </div>

            <label className='input-label txt'>Contraseña:</label>
            <div className="input-group txt">
              <input
                type="password"
                {...register("password", { required: "La contraseña es requerida" })}
                className="input-field"
                placeholder="Contraseña"
              />
              {errors.password && <p className="error-message">{errors.password.message}</p>}
            </div>

            <Turnstile ref={captchaRef} action="login" onToken={setCaptchaToken} />

            <button type="submit" className="submit-button h1-form" disabled={!captchaToken}>Iniciar Sesión</button>
          </form>

          <p className="login-footer txt">
            ¿Aún no tienes una cuenta?
            <Link to="/register" className="link"> Regístrate ahora</Link>
          </p>
          <p className="login-footer txt">
            <Link to="/forgot-password" className="link">¿Olvidaste tu contraseña?</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
