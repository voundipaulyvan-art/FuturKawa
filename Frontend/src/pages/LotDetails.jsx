import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MeasureChart from '../components/MeasureChart.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { getAlerts, getLotById, getLotMeasures } from '../api/api.js';
import { mapAlert } from '../api/mappers.js';
import { countryThresholds, getDaysInStorage } from '../data/mockData.js';

const countryKey = {
  Brésil: 'Bresil',
  Équateur: 'Equateur',
  Colombie: 'Colombie'
};

export default function LotDetails() {
  const { id } = useParams();
  const [lot, setLot] = useState(null);
  const [measures, setMeasures] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadLot = async () => {
      try {
        setIsLoading(true);
        const [lotResponse, measuresResponse, alertsResponse] = await Promise.all([
          getLotById(id),
          getLotMeasures(id),
          getAlerts()
        ]);
        setLot(lotResponse.data);
        setMeasures((measuresResponse.data.data ?? []).map((measure) => ({
          date: new Date(measure.timestamp).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
          temperature: measure.temperature,
          humidity: measure.humidity
        })));
        setAlerts((alertsResponse.data.data ?? []).map(mapAlert).filter((alert) => alert.lotId === id));
      } catch {
        setLot(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadLot();
  }, [id]);

  if (isLoading) {
    return (
      <section className="page">
        <div className="panel empty-page">
          <h2>Chargement du lot...</h2>
        </div>
      </section>
    );
  }

  if (!lot) {
    return (
      <section className="page">
        <div className="panel empty-page">
          <h2>Lot introuvable</h2>
          <Link className="primary-button" to="/stocks">
            Retour aux stocks
          </Link>
        </div>
      </section>
    );
  }

  const thresholds = countryThresholds[countryKey[lot.country]];
  const lotAlerts = alerts;

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Détail du lot</p>
          <h2>{lot.id}</h2>
        </div>
        <Link className="secondary-link" to="/stocks">
          Retour aux stocks
        </Link>
      </div>

      <section className="detail-grid">
        <article className="panel detail-card">
          <h3>Informations du lot</h3>
          <dl>
            <div>
              <dt>Pays</dt>
              <dd>{lot.country}</dd>
            </div>
            <div>
              <dt>Exploitation</dt>
              <dd>{lot.farm}</dd>
            </div>
            <div>
              <dt>Entrepôt</dt>
              <dd>{lot.warehouse}</dd>
            </div>
            <div>
              <dt>Date de stockage</dt>
              <dd>
                {lot.storageDate} ({getDaysInStorage(lot.storageDate)} jours)
              </dd>
            </div>
            <div>
              <dt>Quantité</dt>
              <dd>{lot.quantityKg.toLocaleString('fr-FR')} kg</dd>
            </div>
            <div>
              <dt>Qualité</dt>
              <dd>{lot.quality}</dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd>
                <StatusBadge status={lot.status} />
              </dd>
            </div>
          </dl>
        </article>

        <article className="panel detail-card">
          <h3>Alertes liées</h3>
          {lotAlerts.length > 0 ? (
            <div className="alert-list">
              {lotAlerts.map((alert) => (
                <div key={alert.id} className="alert-item">
                  <strong>{alert.type}</strong>
                  <p>{alert.message}</p>
                  <StatusBadge status={alert.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">Aucune alerte liée à ce lot.</p>
          )}
        </article>
      </section>

      <div className="charts-grid">
        <MeasureChart
          measures={measures}
          metric="temperature"
          label="Température (°C)"
          color="#b45309"
          idealValue={thresholds.idealTemp}
        />
        <MeasureChart
          measures={measures}
          metric="humidity"
          label="Humidité (%)"
          color="#2563eb"
          idealValue={thresholds.idealHumidity}
        />
      </div>
    </section>
  );
}
