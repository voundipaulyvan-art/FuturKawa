import { useMemo, useState } from 'react';
import AlertTable from '../components/AlertTable.jsx';
import FilterBar from '../components/FilterBar.jsx';
import StatCard from '../components/StatCard.jsx';
import { useAlerts } from '../context/AlertsContext.jsx';
import { countries } from '../data/mockData.js';

const types = ['Tous les types', 'température', 'humidité', 'péremption'];
const statuses = ['Tous', 'Non résolue', 'Résolue'];

export default function Alerts() {
  const { alerts, resolveAlert, reloadAlerts, error } = useAlerts();
  const [country, setCountry] = useState('Tous les pays');
  const [type, setType] = useState('Tous les types');
  const [status, setStatus] = useState('Tous');
  const [query, setQuery] = useState('');
  const [notification, setNotification] = useState('');

  const stats = useMemo(() => {
    const active = alerts.filter((alert) => alert.status === 'Non résolue');
    return {
      active: active.length,
      temperature: active.filter((alert) => alert.type === 'température').length,
      humidity: active.filter((alert) => alert.type === 'humidité').length,
      expiry: active.filter((alert) => alert.type === 'péremption').length
    };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return alerts.filter((alert) => {
      const matchesCountry = country === 'Tous les pays' || alert.country === country;
      const matchesType = type === 'Tous les types' || alert.type === type;
      const matchesStatus = status === 'Tous' || alert.status === status;
      const searchable = `${alert.lotId} ${alert.type} ${alert.message} ${alert.country}`.toLowerCase();
      return matchesCountry && matchesType && matchesStatus && searchable.includes(normalizedQuery);
    });
  }, [alerts, country, query, status, type]);

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      setNotification('Alerte marquée comme résolue dans PostgreSQL.');
    } catch {
      setNotification('Impossible de résoudre cette alerte.');
    }
  };

  const checkNow = async () => {
    await reloadAlerts();
    setNotification('Alertes rechargées depuis PostgreSQL.');
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Qualité & conformité</p>
          <h2>Centre d’Alertes</h2>
        </div>
        <button className="secondary-button" type="button" onClick={checkNow}>
          Vérifier maintenant
        </button>
      </div>

      {(notification || error) && <div className="toast">{notification || error}</div>}

      <div className="stats-grid">
        <StatCard label="Alertes actives" value={stats.active} helper="Non résolues" tone="warning" />
        <StatCard label="Température" value={stats.temperature} helper="Hors plage" tone="danger" />
        <StatCard label="Humidité" value={stats.humidity} helper="Hors plage" tone="warning" />
        <StatCard label="Péremption" value={stats.expiry} helper="Lots expirés" />
      </div>

      <section className="panel">
        <FilterBar>
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option>Tous les pays</option>
            {countries.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select value={type} onChange={(event) => setType(event.target.value)}>
            {types.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            type="search"
            placeholder="Rechercher une alerte..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </FilterBar>
        <AlertTable alerts={filteredAlerts} onResolve={handleResolve} />
      </section>
    </section>
  );
}
