import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';

const pageTitles = {
  '/dashboard': 'Vue d’ensemble',
  '/stocks': 'Gestion des stocks',
  '/alertes': 'Centre d’alertes',
  '/capteur': 'Banc de test capteur',
  '/capteurs': 'Banc de test capteur',
  '/parametres': 'Paramètres'
};

export default function Header() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title = pathname.startsWith('/lots/') ? 'Détail du lot' : pageTitles[pathname] || 'FutureKawa';

  return (
    <header className="global-header">
      <div>
        <span className="global-header-kicker">FutureKawa</span>
        <strong>{title}</strong>
      </div>
      <div className="header-actions">
        <div className="header-user">
          <span className="user-avatar">A</span>
          <div>
            <strong>{user?.name || 'Admin'}</strong>
            <span>Administrateur</span>
          </div>
        </div>
        <NotificationBell />
      </div>
    </header>
  );
}

