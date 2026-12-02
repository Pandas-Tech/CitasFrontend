import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import GestionPersonas from './pages/GestionPersonas';
import Servicios from './pages/Servicios';
import ConfiguracionAgenda from './pages/ConfiguracionAgenda';
import Rendimiento from './pages/Rendimiento';
import Citas from './pages/Citas';
import TicketCita from './pages/TicketCita';
import EscanerCitas from './pages/EscanerCitas';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/servicios" element={<Servicios />} />
        <Route path="/citas" element={<Citas />} />
        <Route path="/tickets/cita/:id_cita" element={<TicketCita />} />
        <Route path="/scanner-citas" element={<EscanerCitas />} />
        {/* El componente y la API limitan el acceso a ADMIN y EMPLEADO. */}
        <Route path="/rendimiento" element={<Rendimiento />} />
        <Route element={<AdminRoute />}>
          <Route path="/gestion" element={<GestionPersonas />} />
          <Route path="/configuracion-agenda" element={<ConfiguracionAgenda />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}