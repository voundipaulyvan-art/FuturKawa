import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Sidebar from './components/Sidebar.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Stocks from './pages/Stocks.jsx';
import LotDetails from './pages/LotDetails.jsx';
import Alerts from './pages/Alerts.jsx';
import Sensors from './pages/Sensors.jsx';
import Settings from './pages/Settings.jsx';
import Login from './pages/Login.jsx';

function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-body">
        <Header />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/stocks" element={<Stocks />} />
            <Route path="/lots/:id" element={<LotDetails />} />
            <Route path="/alertes" element={<Alerts />} />
            <Route path="/capteur" element={<Sensors />} />
            <Route path="/capteurs" element={<Navigate to="/capteur" replace />} />
            <Route path="/parametres" element={<Settings />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/*" element={<AppLayout />} />
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
