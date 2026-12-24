// Título de una página del panel, con su dato debajo y su botón a la derecha
const Encabezado = ({ titulo, nota, children }) => (
  <header className="encabezado">
    <div>
      <h1>{titulo}</h1>
      {nota && <p>{nota}</p>}
    </div>
    {children}
  </header>
);

export default Encabezado;
