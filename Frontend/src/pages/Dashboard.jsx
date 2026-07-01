import { useEffect, useState } from 'react';
import AlertTable from '../components/AlertTable.jsx';
import CountryStatus from '../components/CountryStatus.jsx';
import LotTable from '../components/LotTable.jsx';
import StatCard from '../components/StatCard.jsx';
import { getDashboard, getLots } from '../api/api.js';
import { mapAlert, mapCountryStatus } from '../api/mappers.js';

export default function Dashboard() {
  const [dashboard, setDashboard] = useState({
    totals: { lots: 0, activeAlerts: 0, connectedCountries: 0, expiredLots: 0 },
    lots: [],
    alerts: [],
    countryStatus: []
  });
  const [notification, setNotification] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [dashboardResponse, lotsResponse] = await Promise.all([getDashboard(), getLots()]);
        const payload = dashboardResponse.data;
        setDashboard({
          totals: {
            lots: payload.totalLots,
            activeAlerts: payload.activeAlerts,
            connectedCountries: payload.connectedCountries,
            expiredLots: payload.expiredLots
          },
          lots: (lotsResponse.data.data ?? []).slice(0, 5),
          alerts: (payload.recentAlerts ?? []).map(mapAlert),
          countryStatus: (payload.countryStatus ?? []).map(mapCountryStatus)
        });
        setNotification('');
      } catch {
        setNotification('Impossible de charger le dashboard depuis PostgreSQL.');
      }
    };

    loadDashboard();
  }, []);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Siège international</p>
          <h2>Dashboard de supervision</h2>
        </div>
        <span className="header-pill">PostgreSQL siège</span>
      </div>

      {notification && <div className="toast">{notification}</div>}

      <div className="stats-grid">
        <StatCard label="Total des lots" value={dashboard.totals.lots} helper="Tous pays confondus" />
        <StatCard label="Alertes actives" value={dashboard.totals.activeAlerts} helper="À traiter" tone="warning" />
        <StatCard label="Pays connectés" value={dashboard.totals.connectedCountries} helper="Sur 3 pays" tone="success" />
        <StatCard label="Lots périmés" value={dashboard.totals.expiredLots} helper="Stockage > 365 jours" tone="danger" />
      </div>

      <div className="dashboard-grid">
        <section className="panel panel-wide">
          <div className="panel-header">
            <h3>Lots prioritaires FIFO</h3>
            <p>Les plus anciens apparaissent en premier.</p>
          </div>
          <LotTable lots={dashboard.lots} compact />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h3>Statut par pays</h3>
            <p>Connectivité des entrepôts.</p>
          </div>
          <CountryStatus countries={dashboard.countryStatus} />
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>Alertes récentes</h3>
          <p>Qualité, péremption et capteurs.</p>
        </div>
        <AlertTable alerts={dashboard.alerts} />
      </section>
    </section>
  );
}
