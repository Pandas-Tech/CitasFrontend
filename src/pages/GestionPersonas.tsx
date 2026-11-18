import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import UsuariosPanel from '../components/gestion/UsuariosPanel';
import FichasPanel from '../components/gestion/FichasPanel';
import logo from '../assets/images/logo-dary-nails.png';
import '../assets/css/GestionPersonas.css';

type Seccion = 'usuarios' | 'clientas' | 'empleados';

export default function GestionPersonas() {
  const [seccion, setSeccion] = useState<Seccion>('usuarios');
  const { usuario, logout } = useAuth();

  return (
    <div className="gp-pagina">
      <header className="gp-header">
        <Link to="/dashboard" className="gp-marca">
          <img src={logo} alt="Logo de Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <div className="gp-header-acciones">
          <ThemeToggle />
          <span>{usuario?.nombre} · Administración</span>
          <Link to="/dashboard" className="gp-volver">← Dashboard</Link>
          <button type="button" className="gp-salir" onClick={logout}>Salir</button>
        </div>
      </header>

      <main className="gp-contenedor">
        <div className="gp-encabezado">
          <div>
            <p className="gp-kicker">GESTIÓN DEL ESTUDIO ✿</p>
            <h1>Personas de <em>Dary Nails.</em></h1>
            <p>Administra las cuentas de acceso, las clientas y tu equipo de trabajo desde un mismo lugar.</p>
          </div>
        </div>
        <div className="gp-pestanas" role="tablist" aria-label="Módulos de gestión">
          <button type="button" role="tab" aria-selected={seccion === 'usuarios'} className={seccion === 'usuarios' ? 'gp-pestana activa' : 'gp-pestana'} onClick={() => setSeccion('usuarios')}>Usuarios</button>
          <button type="button" role="tab" aria-selected={seccion === 'clientas'} className={seccion === 'clientas' ? 'gp-pestana activa' : 'gp-pestana'} onClick={() => setSeccion('clientas')}>Clientas</button>
          <button type="button" role="tab" aria-selected={seccion === 'empleados'} className={seccion === 'empleados' ? 'gp-pestana activa' : 'gp-pestana'} onClick={() => setSeccion('empleados')}>Empleados</button>
        </div>
        {seccion === 'usuarios' && <UsuariosPanel />}
        {seccion === 'clientas' && <FichasPanel key="clientes" tipo="clientes" />}
        {seccion === 'empleados' && <FichasPanel key="empleados" tipo="empleados" />}
        <footer className="gp-footer">DARY NAILS · ADMINISTRACIÓN · HECHO CON CARIÑO ♡</footer>
      </main>
    </div>
  );
}
