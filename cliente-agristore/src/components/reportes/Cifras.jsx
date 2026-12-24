// Las cifras grandes de arriba. `datos`: [[qué es, cuánto, aclaración], …]
const Cifras = ({ datos }) => (
  <dl className="cifras">
    {datos.map(([que, cuanto, nota]) => (
      <div key={que}>
        <dt>{que}</dt>
        <dd style={{ '--letras': Math.max(6, cuanto.length) }}>
          {cuanto}
          <small>{nota}</small>
        </dd>
      </div>
    ))}
  </dl>
);

export default Cifras;
