import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAlerts } from '../context/AlertsContext.jsx';

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function playNotificationSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass();

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, ctx.currentTime);
    oscillator.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.3);
  } catch {
    // Ignoré si l'AudioContext est bloqué
  }
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const { unresolvedAlerts } = useAlerts();
  const location = useLocation();
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const previousCountRef = useRef(unresolvedAlerts.length);

  // ⭐ Nombre d'alertes "vues" par l'admin (réinitialisé au clic sur la cloche)
  const [seenCount, setSeenCount] = useState(unresolvedAlerts.length);

  const unseenCount = Math.max(0, unresolvedAlerts.length - seenCount);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  // Joue un son uniquement quand de nouvelles alertes apparaissent
  useEffect(() => {
    if (unresolvedAlerts.length > previousCountRef.current) {
      playNotificationSound();
    }
    previousCountRef.current = unresolvedAlerts.length;
  }, [unresolvedAlerts.length]);

  const toggleDropdown = () => {
    setIsOpen((current) => {
      const next = !current;
      if (next) {
        // ⭐ Marquer comme vues à l'ouverture du dropdown
        setSeenCount(unresolvedAlerts.length);
      }
      return next;
    });
  };

  const goToAlerts = () => {
    setIsOpen(false);
    setSeenCount(unresolvedAlerts.length);
    navigate('/alertes');
  };

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        className="bell-button"
        type="button"
        aria-label={`${unseenCount} nouvelle${unseenCount > 1 ? 's' : ''} notification${unseenCount > 1 ? 's' : ''}`}
        aria-expanded={isOpen}
        onClick={toggleDropdown}
      >
        <BellIcon />
        {unseenCount > 0 && <span className="notification-count">{unseenCount}</span>}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-dropdown-header">
            <div>
              <strong>Notifications</strong>
              <span>{unresolvedAlerts.length} alerte{unresolvedAlerts.length > 1 ? 's' : ''} active{unresolvedAlerts.length > 1 ? 's' : ''}</span>
            </div>
          </div>

          <div className="notification-list">
            {unresolvedAlerts.length > 0 ? (
              unresolvedAlerts.slice(0, 5).map((alert) => (
                <article className="notification-item" key={alert.id}>
                  <div className="notification-meta">
                    <strong>{alert.type}</strong>
                    <span>{alert.status}</span>
                  </div>
                  <p>{alert.country} · {alert.lotId}</p>
                  <span className="notification-message">{alert.message}</span>
                  <time>{alert.date}</time>
                </article>
              ))
            ) : (
              <p className="notification-empty">Aucune notification</p>
            )}
          </div>

          <button className="notification-footer" type="button" onClick={goToAlerts}>
            Voir toutes les alertes
          </button>
        </div>
      )}
    </div>
  );
}