import { useEffect, useState } from 'react';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { IS_DEMO, getCountryMeasures } from '../api/api.js';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const COUNTRY_APIS = {
  Équateur: 'http://localhost:3002',
  Brésil: 'http://localhost:3001',
  Colombie: 'http://localhost:3003',
};

const THRESHOLDS = {
  Équateur: { tempMin: 28, tempMax: 34, humMin: 58, humMax: 62 },
  Brésil:   { tempMin: 26, tempMax: 32, humMin: 53, humMax: 57 },
  Colombie: { tempMin: 23, tempMax: 29, humMin: 78, humMax: 82 },
};
const REFRESH_INTERVAL = 10000;

export default function Sensors() {
  const [country, setCountry] = useState('Équateur');
  const [measures, setMeasures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState(null);

  const apiBase = COUNTRY_APIS[country];
  const thresholds = THRESHOLDS[country];
  const latest = measures[0];

  const getStatus = (measure) => {
    if (!thresholds || !measure) return 'Inconnu';
    const tempOk = measure.temperature >= thresholds.tempMin && measure.temperature <= thresholds.tempMax;
    const humOk = measure.humidite >= thresholds.humMin && measure.humidite <= thresholds.humMax;
    return tempOk && humOk ? 'Conforme' : 'Alerte';
  };

  const loadMeasures = async () => {
    if (!apiBase) return;
    setLoading(true);
    try {
      const response = await getCountryMeasures(apiBase);
      setMeasures(response.data.data ?? []);
      setLastRefresh(new Date());
      setError('');
    } catch {
      setError(`Impossible de joindre le backend ${country}.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMeasures([]);
    setError('');
    if (!apiBase) {
      setError(`Le backend ${country} n'est pas encore disponible.`);
      return;
    }
    loadMeasures();
    const interval = setInterval(loadMeasures, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [country]);

  const reversedMeasures = [...measures].reverse();

  const labels = reversedMeasures.map((m) =>
    new Date(m.date_mesure).toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit'
    })
  );

  const tempData = {
    labels,
    datasets: [{
      label: 'Température (°C)',
      data: reversedMeasures.map((m) => m.temperature),
      borderColor: '#e05c2a',
      backgroundColor: 'rgba(224,92,42,0.1)',
      pointBackgroundColor: reversedMeasures.map((m) =>
        m.temperature >= (thresholds?.tempMin ?? 0) && m.temperature <= (thresholds?.tempMax ?? 999)
          ? '#2d6a4f' : '#e05c2a'
      ),
      pointRadius: 5,
      tension: 0.3,
      fill: true
    }]
  };

  const humData = {
    labels,
    datasets: [{
      label: 'Humidité (%)',
      data: reversedMeasures.map((m) => m.humidite),
      borderColor: '#2d6a4f',
      backgroundColor: 'rgba(45,106,79,0.1)',
      pointBackgroundColor: reversedMeasures.map((m) =>
        m.humidite >= (thresholds?.humMin ?? 0) && m.humidite <= (thresholds?.humMax ?? 999)
          ? '#2d6a4f' : '#e05c2a'
      ),
      pointRadius: 5,
      tension: 0.3,
      fill: true
    }]
  };

  const chartOptions = (label, min, max) => ({
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.parsed.y} ${label.includes('°C') ? '°C' : '%'}`
        }
      }
    },
    scales: {
      y: {
        suggestedMin: (min ?? 0) - 10,
        suggestedMax: (max ?? 100) + 10,
        grid: { color: 'rgba(0,0,0,0.05)' }
      },
      x: {
        grid: { display: false },
        ticks: { maxRotation: 45, font: { size: 11 } }
      }
    }
  });

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Supervision IoT</p>
          <h2>Mesures Capteurs</h2>
          <p className="muted">
            Données en temps réel — rafraîchissement toutes les 10s
            {lastRefresh && ` · Dernière mise à jour : ${lastRefresh.toLocaleTimeString('fr-FR')}`}
          </p>
        </div>
        <div className="button-row">
          {!IS_DEMO && (
            <>
              <a className="secondary-button" href="http://localhost:3000/api-docs/" target="_blank" rel="noreferrer">
                Swagger Siège
              </a>
              <a className="secondary-button" href="http://localhost:3001/api-docs/" target="_blank" rel="noreferrer">
                Swagger Brésil
              </a>
              <a className="secondary-button" href="http://localhost:3002/api-docs/" target="_blank" rel="noreferrer">
                Swagger Équateur
              </a>
              <a className="secondary-button" href="http://localhost:3003/api-docs/" target="_blank" rel="noreferrer">
                Swagger Colombie
              </a>
            </>
          )}
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="secondary-button"
            style={{ cursor: 'pointer' }}
          >
            {Object.keys(COUNTRY_APIS).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button className="secondary-button" onClick={loadMeasures} disabled={!apiBase || loading}>
            {loading ? 'Chargement…' : '↻ Actualiser'}
          </button>
        </div>
      </div>

      {error && <div className="toast">{error}</div>}

      {/* Cartes temps réel */}
      {latest && (
        <div className="stats-grid">
          <StatCard
            label="Température"
            value={`${latest.temperature} °C`}
            helper={`Plage : ${thresholds?.tempMin}–${thresholds?.tempMax} °C`}
            tone={latest.temperature < thresholds?.tempMin || latest.temperature > thresholds?.tempMax ? 'danger' : 'default'}
          />
          <StatCard
            label="Humidité"
            value={`${latest.humidite} %`}
            helper={`Plage : ${thresholds?.humMin}–${thresholds?.humMax} %`}
            tone={latest.humidite < thresholds?.humMin || latest.humidite > thresholds?.humMax ? 'warning' : 'default'}
          />
          <StatCard
            label="Entrepôt"
            value={latest.entrepot_nom}
            helper={`Lot #${latest.lot_id}`}
          />
          <StatCard
            label="Statut"
            value={getStatus(latest)}
            helper={`Mesure #${latest.id}`}
            tone={getStatus(latest) === 'Alerte' ? 'danger' : 'default'}
          />
        </div>
      )}

      {!latest && !error && !loading && (
        <div className="stats-grid">
          <StatCard label="Température" value="—" helper="Aucune mesure" />
          <StatCard label="Humidité" value="—" helper="Aucune mesure" />
          <StatCard label="Entrepôt" value="—" helper="Aucune mesure" />
          <StatCard label="Statut" value="—" helper="Aucune mesure" />
        </div>
      )}

      {/* Graphiques */}
      {measures.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', margin: '1.5rem 0' }}>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Température dans le temps</h3>
                <p className="muted">Plage idéale : {thresholds?.tempMin}–{thresholds?.tempMax} °C</p>
              </div>
            </div>
            <Line data={tempData} options={chartOptions('°C', thresholds?.tempMin, thresholds?.tempMax)} />
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Humidité dans le temps</h3>
                <p className="muted">Plage idéale : {thresholds?.humMin}–{thresholds?.humMax} %</p>
              </div>
            </div>
            <Line data={humData} options={chartOptions('%', thresholds?.humMin, thresholds?.humMax)} />
          </section>
        </div>
      )}

      {/* Historique des mesures */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Historique des mesures — {country}</h3>
            <p className="muted">{measures.length} mesure(s) enregistrée(s)</p>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Entrepôt</th>
                <th>Lot</th>
                <th>Température</th>
                <th>Humidité</th>
                <th>Date</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {measures.map((m) => (
                <tr key={m.id}>
                  <td className="strong">#{m.id}</td>
                  <td>{m.entrepot_nom}</td>
                  <td>#{m.lot_id}</td>
                  <td style={{ color: (m.temperature < (thresholds?.tempMin ?? 0) || m.temperature > (thresholds?.tempMax ?? 999)) ? 'var(--danger)' : 'inherit' }}>
                    {m.temperature} °C
                  </td>
                  <td style={{ color: (m.humidite < (thresholds?.humMin ?? 0) || m.humidite > (thresholds?.humMax ?? 999)) ? 'var(--warning)' : 'inherit' }}>
                    {m.humidite} %
                  </td>
                  <td>{new Date(m.date_mesure).toLocaleString('fr-FR')}</td>
                  <td><StatusBadge status={getStatus(m)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {measures.length === 0 && !loading && (
            <p className="empty-state">Aucune mesure disponible.</p>
          )}
          {loading && <p className="empty-state">Chargement…</p>}
        </div>
      </section>
    </section>
  );
}