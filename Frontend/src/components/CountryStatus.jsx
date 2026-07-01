import StatusBadge from './StatusBadge.jsx';

export default function CountryStatus({ countries }) {
  return (
    <div className="country-grid">
      {countries.map((item) => (
        <article className="country-card" key={item.country}>
          <div>
            <h3>{item.country}</h3>
            <p>{item.lots} lots suivis</p>
          </div>
          <StatusBadge status={item.status} />
          <div className="country-meter">
            <span style={{ width: `${(item.connected / item.totalSensors) * 100}%` }} />
          </div>
          <small>
            {item.connected}/{item.totalSensors} capteurs connectés
          </small>
        </article>
      ))}
    </div>
  );
}
