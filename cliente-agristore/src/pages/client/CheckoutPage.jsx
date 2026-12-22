import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { createOrderRequest } from '../../api/orders';
import { getProductRequest } from '../../api/products';
import { formatoPrecio, mensajeDeError } from '../../lib/formato';
import ResumenPedido from '../../components/tienda/ResumenPedido';
import '../../styles/tienda.css';

const CAMPOS = [
    { name: 'nombre', label: 'Nombre de quien recibe', autoComplete: 'name', reglas: { required: true, minLength: 3, maxLength: 120 } },
    { name: 'telefono', label: 'Teléfono', autoComplete: 'tel', type: 'tel', reglas: { required: true, pattern: /^\+?[\d\s-]{10,20}$/ } },
    { name: 'calle', label: 'Calle y número', autoComplete: 'address-line1', reglas: { required: true, minLength: 3, maxLength: 200 }, ancho: true },
    { name: 'colonia', label: 'Colonia (opcional)', autoComplete: 'address-line2', reglas: { maxLength: 120 } },
    { name: 'cp', label: 'Código postal', autoComplete: 'postal-code', inputMode: 'numeric', reglas: { required: true, pattern: /^\d{5}$/ } },
    { name: 'ciudad', label: 'Ciudad o municipio', autoComplete: 'address-level2', reglas: { required: true, minLength: 2, maxLength: 120 } },
    { name: 'estado', label: 'Estado', autoComplete: 'address-level1', reglas: { required: true, minLength: 2, maxLength: 80 } },
    { name: 'referencias', label: 'Referencias para la entrega (opcional)', reglas: { maxLength: 300 }, ancho: true },
];

const MENSAJES = {
    required: 'Este campo es obligatorio',
    minLength: 'Es demasiado corto',
    maxLength: 'Es demasiado largo',
    pattern: 'El formato no es válido',
};

function CheckoutPage() {
    const { items, subtotal, envio, total, vaciar, sincronizarProducto } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [enviando, setEnviando] = useState(false);

    const { register, handleSubmit, formState: { errors } } = useForm({
        defaultValues: {
            nombre: [user?.realName, user?.lastName].filter(Boolean).join(' '),
            telefono: user?.phoneNumber || '',
        },
    });

    if (items.length === 0 && !enviando) return <Navigate to="/cart" replace />;

    const confirmar = handleSubmit(async (direccion) => {
        setEnviando(true);
        try {
            const { data } = await createOrderRequest({
                items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
                direccion,
            });
            vaciar();
            toast.success(`Pedido ${data.numero} confirmado`);
            navigate(`/cuenta/pedidos/${data._id}`, { replace: true });
        } catch (error) {
            const data = error.response?.data;
            // Sin existencias suficientes: se actualiza el carrito con lo que hay
            if (data?.code === 'OUT_OF_STOCK' || data?.code === 'PRODUCT_NOT_FOUND') {
                try {
                    const { data: producto } = await getProductRequest(data.product);
                    sincronizarProducto(producto);
                } catch {
                    sincronizarProducto({ _id: data.product, stock: 0 });
                }
            }
            toast.error(mensajeDeError(error, 'No se pudo confirmar el pedido'));
            setEnviando(false);
        }
    });

    return (
        <section className="tienda-pagina">
            <h1 className="tienda-titulo">Finalizar compra</h1>
            <form className="tienda-dos-columnas" onSubmit={confirmar} noValidate>
                <div>
                    <section className="tienda-tarjeta">
                        <h2>Dirección de envío</h2>
                        <div className="tienda-formulario">
                            {CAMPOS.map(({ name, label, reglas, ancho, ...input }) => (
                                <label key={name} className={ancho ? 'tienda-campo tienda-campo--ancho' : 'tienda-campo'}>
                                    <span>{label}</span>
                                    <input {...input} {...register(name, reglas)} aria-invalid={errors[name] ? 'true' : 'false'} />
                                    {errors[name] && <small role="alert">{MENSAJES[errors[name].type] || 'Revisa este campo'}</small>}
                                </label>
                            ))}
                        </div>
                    </section>

                    <section className="tienda-tarjeta">
                        <h2>Pago</h2>
                        <p className="tienda-nota">
                            Pago simulado: al confirmar, el pedido se registra como pagado. No se solicitan ni se guardan datos de tarjeta.
                        </p>
                    </section>
                </div>

                <ResumenPedido subtotal={subtotal} envio={envio} total={total} nota={false}>
                    <ul className="tienda-resumen__items">
                        {items.map((i) => (
                            <li key={i._id}>
                                <span>{i.quantity} × {i.name}</span>
                                <span>{formatoPrecio(i.price * i.quantity)}</span>
                            </li>
                        ))}
                    </ul>
                    <button type="submit" className="tienda-boton tienda-boton--ancho" disabled={enviando}>
                        {enviando ? 'Confirmando…' : `Confirmar pedido · ${formatoPrecio(total)}`}
                    </button>
                    <Link to="/cart" className="tienda-enlace">Volver al carrito</Link>
                </ResumenPedido>
            </form>
        </section>
    );
}

export default CheckoutPage;
