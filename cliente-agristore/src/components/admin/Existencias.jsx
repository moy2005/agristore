const POCAS = 5;

const Existencias = ({ stock }) => {
  if (stock === 0) return <b className="pocas">Agotado</b>;
  if (stock <= POCAS) return <b className="pocas">{stock === 1 ? 'Queda 1' : `Quedan ${stock}`}</b>;
  return (
    <>
      {stock}
      <span className="solo-angosto"> en existencia</span>
    </>
  );
};

export default Existencias;
