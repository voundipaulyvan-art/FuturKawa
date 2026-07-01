import StatusBadge from './StatusBadge.jsx';

export default function ServiceStatus({ services }) {
  return (
    <div className="service-list">
      {services.map((service) => (
        <div className="service-row" key={service.name}>
          <span>{service.name}</span>
          <StatusBadge status={service.status} />
        </div>
      ))}
    </div>
  );
}
