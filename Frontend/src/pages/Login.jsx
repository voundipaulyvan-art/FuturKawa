import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { IS_DEMO } from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_CREDENTIALS = { email: 'admin@futurekawa.com', password: 'admin123' };

export default function Login() {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const { isAuthenticated, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    const result = login(credentials);

    if (!result.success) {
      setError(result.message);
      return;
    }

    const destination = location.state?.from?.pathname || '/dashboard';
    navigate(destination, { replace: true });
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <span className="login-brand-mark">FK</span>
          <div>
            <h1>FutureKawa</h1>
            <p>Suivi des lots de café</p>
          </div>
        </div>

        <div className="login-heading">
          <p className="eyebrow">Espace sécurisé</p>
          <h2>Connexion</h2>
          <span>Accédez à votre tableau de supervision.</span>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              autoComplete="email"
              autoFocus
              type="email"
              placeholder="admin@futurekawa.com"
              value={credentials.email}
              onChange={(event) => setCredentials((current) => ({ ...current, email: event.target.value }))}
              required
            />
          </label>
          <label>
            Mot de passe
            <input
              autoComplete="current-password"
              type="password"
              placeholder="Votre mot de passe"
              value={credentials.password}
              onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))}
              required
            />
          </label>

          {error && <div className="login-error" role="alert">{error}</div>}

          <button className="login-button" type="submit">Se connecter</button>
        </form>

        {IS_DEMO ? (
          <div className="demo-login-hint">
            <p>
              <strong>Démo en ligne</strong> — données et capteurs IoT simulés.
              <br />
              Email : <code>{DEMO_CREDENTIALS.email}</code> · Mot de passe : <code>{DEMO_CREDENTIALS.password}</code>
            </p>
            <button className="secondary-button" type="button" onClick={() => setCredentials(DEMO_CREDENTIALS)}>
              Remplir les identifiants
            </button>
          </div>
        ) : (
          <p className="login-help">Compte de démonstration FutureKawa</p>
        )}
      </section>
      <aside className="login-visual" aria-hidden="true">
        <div className="coffee-orbit coffee-orbit-one" />
        <div className="coffee-orbit coffee-orbit-two" />
        <div className="login-visual-content">
          <span>Supervision internationale</span>
          <strong>La qualité du café, suivie de la récolte au stockage.</strong>
          <p>Brésil · Équateur · Colombie</p>
        </div>
      </aside>
    </main>
  );
}
