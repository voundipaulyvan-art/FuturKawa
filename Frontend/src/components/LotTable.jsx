import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import { getDaysInStorage, sortLotsFifo } from '../data/mockData.js';

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function LotTable({ lots, compact = false, showAction = true, onEdit, onDelete }) {
  const sortedLots = sortLotsFifo(lots);

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>ID Lot</th>
            <th>Pays</th>
            {!compact && <th>Exploitation</th>}
            <th>Entrepôt</th>
            <th>Date stockage</th>
            <th>Statut</th>
            {!compact && <th>Qualité</th>}
            <th>Quantité (kg)</th>
            {showAction && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {sortedLots.map((lot) => (
            <tr key={lot.id}>
              <td className="strong">{lot.id}</td>
              <td>{lot.country}</td>
              {!compact && <td>{lot.farm}</td>}
              <td>{lot.warehouse}</td>
              <td>
                {lot.storageDate}
                <span className="subtext">{getDaysInStorage(lot.storageDate)} jours</span>
              </td>
              <td>
                <StatusBadge status={lot.status} />
              </td>
              {!compact && <td>{lot.quality}</td>}
              <td>{lot.quantityKg.toLocaleString('fr-FR')}</td>
              {showAction && (
                <td>
                  <div className="table-action-group">
                    <Link className="row-icon-button"  to={`/lots/${lot.id}`} title="Voir les détails" aria-label="Voir les détails">
                      <EyeIcon />
                    </Link>
                    {onEdit && (
                      <button
                        className="row-icon-button" 
                        type="button"
                        title="Modifier"
                        aria-label="Modifier"
                        onClick={() => onEdit(lot)}
                      >
                        <EditIcon />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        className="icon-button row-icon-button-danger"
                        type="button"
                        title="Supprimer"
                        aria-label="Supprimer"
                        onClick={() => onDelete(lot)}
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {sortedLots.length === 0 && <p className="empty-state">Aucun lot ne correspond aux critères.</p>}
    </div>
  );
}