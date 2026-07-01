import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/stocks', label: 'Stocks' },
  { to: '/alertes', label: 'Alertes' },
  { to: '/capteur', label: 'Capteur' },
  { to: '/parametres', label: 'Paramètres' }
];

export default function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">FK</div>
        <div>
          <h1>FutureKawa</h1>
          <p>Supervision café vert</p>
        </div>
      </div>
      <nav className="nav-menu">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="connection-status">
          <span className="online-dot" />
          <div>
            <strong>Admin connecté</strong>
            <small>Version v1.0.0</small>
          </div>
        </div>
        <button className="logout-button" type="button" onClick={handleLogout}>
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
