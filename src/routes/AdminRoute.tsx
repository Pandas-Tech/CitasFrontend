import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminRoute() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <div className="pantalla-carga">Validando permisos...</div>;
  if (usuario?.rol !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
