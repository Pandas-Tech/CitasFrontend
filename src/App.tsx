import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import GestionPersonas from './pages/GestionPersonas';
import Servicios from './pages/Servicios';
import ConfiguracionAgenda from './pages/ConfiguracionAgenda';

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/servicios" element={<Servicios />} />
                <Route element={<AdminRoute />}><Route path="/gestion" element={<GestionPersonas />} /><Route path="/configuracion-agenda" element={<ConfiguracionAgenda />} /></Route>
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}
