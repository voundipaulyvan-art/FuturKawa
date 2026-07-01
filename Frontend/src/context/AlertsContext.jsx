import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getAlerts, resolveAlert as resolveAlertApi } from '../api/api.js';
import { mapAlert } from '../api/mappers.js';

const AlertsContext = createContext(null);

export function AlertsProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState('');

  const loadAlerts = async () => {
    try {
      const response = await getAlerts();
      setAlerts((response.data.data ?? []).map(mapAlert));
      setError('');
    } catch {
      setError('Impossible de charger les alertes depuis PostgreSQL.');
    }
  };

  useEffect(() => {
      loadAlerts();
      const interval = setInterval(loadAlerts, 8000); // ⭐ Rafraîchit toutes les 8 secondes
      return () => clearInterval(interval);
    }, 
  []);


  const resolveAlert = async (id) => {
    const response = await resolveAlertApi(id);
    const resolvedAlert = mapAlert(response.data.alert);
    setAlerts((currentAlerts) => currentAlerts.map((alert) => (alert.id === id ? resolvedAlert : alert)));
  };

  const unresolvedAlerts = useMemo(
    () => alerts.filter((alert) => alert.status === 'Non résolue'),
    [alerts]
  );

  const value = useMemo(
    () => ({
      alerts,
      unresolvedAlerts,
      resolveAlert,
      reloadAlerts: loadAlerts,
      error
    }),
    [alerts, error, unresolvedAlerts]
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}

export function useAlerts() {
  const context = useContext(AlertsContext);

  if (!context) {
    throw new Error('useAlerts doit être utilisé dans AlertsProvider.');
  }

  return context;
}
