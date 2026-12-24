// De aquí se arrastra un renglón para cambiarlo de lugar. Recibe lo que devuelve asa() de useOrden
const Asa = (props) => (
  <button className="asa" {...props}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 9h14M5 15h14" />
    </svg>
  </button>
);

export default Asa;
