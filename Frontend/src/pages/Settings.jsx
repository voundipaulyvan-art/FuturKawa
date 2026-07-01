import { useEffect, useState } from 'react';
import ServiceStatus from '../components/ServiceStatus.jsx';
import SettingsTable from '../components/SettingsTable.jsx';
import { getEmailConfig, getServiceStatus, getThresholds } from '../api/api.js';
import { mapServices, mapThresholds } from '../api/mappers.js';

export default function Settings() {
  const [thresholds, setThresholds] = useState({});
  const [emailConfig, setEmailConfig] = useState({
    smtpServer: '',
    port: '',
    recipients: { Brésil: '', Équateur: '', Colombie: '' },
    frequency: ''
  });
  const [services, setServices] = useState([]);
  const [notification, setNotification] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [thresholdsResponse, emailResponse, servicesResponse] = await Promise.all([
          getThresholds(),
          getEmailConfig(),
          getServiceStatus()
        ]);
        const email = emailResponse.data;
        setThresholds(mapThresholds(thresholdsResponse.data.data ?? []));
        setEmailConfig({
          smtpServer: email.smtpServer,
          port: `${email.port}${email.tls ? ' (TLS)' : ''}`,
          recipients: {
            Brésil: email.recipients?.brazil ?? '',
            Équateur: email.recipients?.ecuador ?? '',
            Colombie: email.recipients?.colombia ?? ''
          },
          frequency: email.frequency
        });
        setServices(mapServices(servicesResponse.data.services ?? []));
        setNotification('');
      } catch {
        setNotification('Impossible de charger les paramètres depuis le backend siège.');
      }
    };

    loadSettings();
  }, []);

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Configuration système</p>
          <h2>Paramètres</h2>
          <p className="muted">Dernière actualisation: {new Date().toLocaleString('fr-FR')}</p>
        </div>
      </div>

      {notification && <div className="toast">{notification}</div>}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Seuils climatiques par pays</h3>
            <p>Ces seuils sont configurés pour l’exploitation. Contactez l’administrateur pour les modifier.</p>
          </div>
        </div>
        <SettingsTable thresholds={thresholds} />
      </section>

      <div className="settings-layout">
        <section className="panel">
          <h3>Configuration email</h3>
          <div className="config-list">
            <div>
              <span>SMTP Server</span>
              <strong>{emailConfig.smtpServer}</strong>
            </div>
            <div>
              <span>Port</span>
              <strong>{emailConfig.port}</strong>
            </div>
            <div>
              <span>Destinataire Brésil</span>
              <a href={`mailto:${emailConfig.recipients.Brésil}`}>{emailConfig.recipients.Brésil}</a>
            </div>
            <div>
              <span>Destinataire Équateur</span>
              <a href={`mailto:${emailConfig.recipients.Équateur}`}>{emailConfig.recipients.Équateur}</a>
            </div>
            <div>
              <span>Destinataire Colombie</span>
              <a href={`mailto:${emailConfig.recipients.Colombie}`}>{emailConfig.recipients.Colombie}</a>
            </div>
            <div>
              <span>Fréquence</span>
              <strong>{emailConfig.frequency}</strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <h3>État des services</h3>
          <ServiceStatus services={services} />
        </section>
      </div>
    </section>
  );
}
