import StatusBadge from './StatusBadge.jsx';

export default function AlertTable({ alerts, onResolve }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Lot</th>
            <th>Type</th>
            <th>Message</th>
            <th>Date</th>
            <th>Pays</th>
            <th>Statut</th>
            {onResolve && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td className="strong">{alert.lotId}</td>
              <td>{alert.type}</td>
              <td>{alert.message}</td>
              <td>{alert.date}</td>
              <td>{alert.country}</td>
              <td>
                <StatusBadge status={alert.status} />
              </td>
              {onResolve && (
                <td>
                  <button className="ghost-button" disabled={alert.status === 'Résolue'} onClick={() => onResolve(alert.id)}>
                    Résoudre
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
