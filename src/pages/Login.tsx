import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import type { RespuestaError } from '../types/auth';
import logo from '../assets/images/logo-dary-nails.png';
import local1 from '../assets/images/local-1.jpg';
import '../assets/css/Login.css';

export default function Login() {
    const { usuario, cargando, login } = useAuth();
    const navigate = useNavigate();
    const [correo, setCorreo] = useState('');
    const [password, setPassword] = useState('');
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState('');

    const iniciarSesion = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setEnviando(true);

        try {
            await login(correo.trim(), password);
            navigate('/dashboard', { replace: true });
        } catch (err: unknown) {
            const mensaje = axios.isAxiosError<RespuestaError>(err)
                ? err.response?.data?.mensaje
                : undefined;
            setError(mensaje || 'No fue posible iniciar sesión. Revisa tus datos o tu conexión.');
        } finally {
            setEnviando(false);
        }
    };

    if (cargando) return <div className="pantalla-carga" role="status">Verificando tu sesión...</div>;
    if (usuario) return <Navigate to="/dashboard" replace />;

    return (
        <main className="login-layout">
            <section className="login-form-panel" aria-label="Iniciar sesión en Dary Nails">
                <div className="dn-theme-login"><ThemeToggle /></div>
                <div className="login-form-content">
                    <div className="brand-lockup">
                        <img className="brand-logo" src={logo} alt="Dary Nails, estudio de uñas" />
                        <div className="brand-rule" aria-hidden="true"><span>✿</span></div>
                    </div>

                    <div className="login-heading">
                        <p className="eyebrow">TU ESPACIO DE BELLEZA</p>
                        <h1>Qué gusto<br /><em>verte de nuevo.</em></h1>
                        <p className="login-subtitle">Inicia sesión para consultar tu agenda y gestionar tus citas.</p>
                    </div>

                    <form className="login-form" onSubmit={iniciarSesion}>
                        <label htmlFor="correo">Correo electrónico</label>
                        <input
                            id="correo"
                            name="correo"
                            type="email"
                            autoComplete="username"
                            placeholder="tu@correo.com"
                            maxLength={255}
                            value={correo}
                            onChange={(e) => setCorreo(e.target.value)}
                            disabled={enviando}
                            required
                        />

                        <label htmlFor="password">Contraseña</label>
                        <div className="password-wrap">
                            <input
                                id="password"
                                name="password"
                                type={mostrarPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                placeholder="Ingresa tu contraseña"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={enviando}
                                required
                            />
                            <button
                                className="password-toggle"
                                type="button"
                                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                aria-pressed={mostrarPassword}
                                onClick={() => setMostrarPassword((actual) => !actual)}
                            >
                                {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                            </button>
                        </div>

                        {error && <p className="login-error" role="alert">{error}</p>}

                        <button className="submit-login" disabled={enviando} type="submit">
                            <span>{enviando ? 'Ingresando...' : 'Iniciar sesión'}</span>
                            <span aria-hidden="true">↗</span>
                        </button>
                    </form>
                    <p className="login-footnote">¿Aún no tienes cuenta? Pronto podrás registrarte desde aquí.</p>
                </div>
                <div className="login-bottom-note">DARY NAILS <span aria-hidden="true">·</span> ESTUDIO DE UÑAS</div>
            </section>

            <section className="login-gallery-panel" aria-label="Conoce nuestro estudio Dary Nails">
                <img
                    className="login-hero-image"
                    src={local1}
                    alt="Interior del estudio Dary Nails con su área de manicura, esmaltes y decoración floral"
                />
                <div className="gallery-topline">CONOCE NUESTRO ESPACIO <span aria-hidden="true">✿</span></div>
                <div className="gallery-message">
                    <p>ESTUDIO DE UÑAS</p>
                    <h2>Un espacio para <em>consentirte.</em></h2>
                </div>
            </section>
        </main>
    );
}
