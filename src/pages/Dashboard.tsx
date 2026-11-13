import { useAuth } from '../context/AuthContext';
import logo from '../assets/images/logo-dary-nails.png';
import local from '../assets/images/local-1.jpg';
import detalle from '../assets/images/local-3.jpg';
import '../assets/css/Dashboard.css';

const titulos: Record<string, string> = {
    ADMIN: 'Panel de administración',
    EMPLEADO: 'Mi agenda de trabajo',
    CLIENTE: 'Mis citas',
};

const subtitulos: Record<string, string> = {
    ADMIN: 'Todo listo para administrar la experiencia Dary Nails.',
    EMPLEADO: 'Tu espacio para consultar horarios y próximas citas.',
    CLIENTE: 'Tu rincón para organizar tus próximas visitas.',
};

export default function Dashboard() {
    const { usuario, logout } = useAuth();
    if (!usuario) return null;

    const nombre = [usuario.nombre, usuario.apellido].filter(Boolean).join(' ');

    return (
        <main className="dashboard-page">
            <header className="dashboard-header">
                <div className="dashboard-brand">
                    <img src={logo} alt="Dary Nails" />
                    <div><strong>Dary Nails</strong><span>ESTUDIO DE UÑAS</span></div>
                </div>
                <div className="dashboard-header-actions">
                    <span className="dashboard-user-name">{usuario.nombre}</span>
                    <button className="dashboard-logout" type="button" onClick={logout}>Cerrar sesión</button>
                </div>
            </header>

            <div className="dashboard-main">
                <div className="dashboard-welcome">
                    <div>
                        <p className="dashboard-eyebrow">BIENVENIDA A TU ESPACIO ✿</p>
                        <h1>¡Hola, {usuario.nombre}! <span aria-hidden="true">✳</span></h1>
                        <p>{subtitulos[usuario.rol] ?? 'Bienvenida al sistema de agenda Dary Nails.'}</p>
                    </div>
                    <span className="dashboard-role-pill">{usuario.rol}</span>
                </div>

                <div className="dashboard-grid">
                    <section className="dashboard-info" aria-label="Datos de la cuenta">
                        <p className="dashboard-eyebrow">MI CUENTA</p>
                        <h2>{titulos[usuario.rol] ?? 'Mi cuenta'}</h2>
                        <div className="dashboard-divider" />
                        <dl className="dashboard-details">
                            <div><dt>Nombre</dt><dd>{nombre}</dd></div>
                            <div><dt>Correo electrónico</dt><dd>{usuario.correo}</dd></div>
                            <div><dt>Rol</dt><dd>{usuario.rol}</dd></div>
                        </dl>
                        <div className="dashboard-next">
                            <strong>Próximamente en tu agenda</strong>
                            <p>Desde aquí podrás acceder a servicios, horarios y reservaciones. El acceso con Node y Supabase ya está conectado.</p>
                        </div>
                    </section>

                    <section className="dashboard-visual" aria-label="Nuestro estudio">
                        <img className="dashboard-visual-main" src={local} alt="Vista del interior de Dary Nails" />
                        <div className="dashboard-visual-overlay">
                            <p>NUESTRO ESTUDIO</p>
                            <h2>Tu momento<br /><em>de consentirte.</em></h2>
                        </div>
                        <img className="dashboard-detail-photo" src={detalle} alt="Detalle del área de uñas" />
                    </section>
                </div>
                <footer className="dashboard-footer">DARY NAILS · ESTUDIO DE UÑAS · HECHO CON CARIÑO</footer>
            </div>
        </main>
    );
}
