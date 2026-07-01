const statusClassMap = {
  Conforme: 'badge badge-success',
  Alerte: 'badge badge-warning',
  Périmé: 'badge badge-danger',
  Expédié: 'badge badge-info',
  Ouverte: 'badge badge-warning',
  Traitée: 'badge badge-success',
  'Non résolue': 'badge badge-warning',
  Résolue: 'badge badge-success',
  Connecté: 'badge badge-success',
  Déconnecté: 'badge badge-danger',
  Attention: 'badge badge-warning',
  'En ligne': 'badge badge-success'
};

export default function StatusBadge({ status }) {
  return <span className={statusClassMap[status] || 'badge'}>{status}</span>;
}
