import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import logo from '../assets/images/logo-dary-nails.png';
import { escanearTicket } from '../api/tickets';
import type { ResultadoEscaneo } from '../types/tickets';
import '../assets/css/Tickets.css';

const ZONA = 'America/Mexico_City';
const fechaHora = (iso: string | null) => !iso ? '—' : new Date(iso).toLocaleString('es-MX', {
  timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true,
});
const mensajeError = (error: unknown) => axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string'
  ? error.response.data.mensaje
  : 'No se pudo procesar el ticket.';

export default function EscanerCitas() {
  const { usuario, logout } = useAuth();
  const [token, setToken] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState<ResultadoEscaneo | null>(null);
  const [escaneando, setEscaneando] = useState(false);
  const scannerRef = useRef<any>(null);
  const procesadoRef = useRef(false);
  const puedeEscanear = useMemo(() => usuario?.rol === 'ADMIN' || usuario?.rol === 'EMPLEADO', [usuario?.rol]);

  useEffect(() => {
    if (!puedeEscanear) return undefined;
    let cancelado = false;

    const montarScanner = async () => {
      const { Html5QrcodeScanner } = await import('html5-qrcode');
      if (cancelado) return;
      const scanner = new Html5QrcodeScanner('dn-qr-reader', {
        fps: 10,
        qrbox: { width: 260, height: 260 },
        rememberLastUsedCamera: true,
      }, false);
      scannerRef.current = scanner;
      scanner.render(async (texto) => {
        if (procesadoRef.current) return;
        procesadoRef.current = true;
        setToken(String(texto).trim());
        await procesar(String(texto).trim());
        setTimeout(() => { procesadoRef.current = false; }, 1500);
      }, () => {});
    };

    void montarScanner();
    return () => {
      cancelado = true;
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puedeEscanear]);

  const procesar = async (valor = token) => {
    const qr = valor.trim();
    if (!qr) {
      setError('Escanea o pega un token válido.');
      return;
    }
    setEscaneando(true); setMensaje(''); setError('');
    try {
      const respuesta = await escanearTicket(qr);
      setResultado(respuesta.cita);
      setMensaje(respuesta.mensaje);
    } catch (err) {
      setResultado(null);
      setError(mensajeError(err));
    } finally {
      setEscaneando(false);
    }
  };

  if (!usuario) return null;
  if (!puedeEscanear) {
    return <main className="dn-ticket-page"><p className="dn-ticket-error">No tienes permiso para usar el escáner.</p></main>;
  }

  return (
    <main className="dn-ticket-layout">
      <header className="dn-ticket-header">
        <Link className="dn-ticket-brand" to="/citas">
          <img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <div className="dn-ticket-actions-top">
          <ThemeToggle />
          <Link to="/citas">Mis citas</Link>
          <Link to="/rendimiento">Rendimiento</Link>
          <button type="button" onClick={logout}>Salir</button>
        </div>
      </header>

      <section className="dn-ticket-page">
        <div className="dn-ticket-intro">
          <p className="dn-ticket-kicker">DARY NAILS · ESCÁNER</p>
          <h1>Escanea el ticket y <em>comienza la cita.</em></h1>
          <p>El escaneo confirmará la asistencia de la clienta y registrará el inicio real del servicio.</p>
        </div>

        <div className="dn-scanner-grid">
          <article className="dn-scanner-card">
            <h2>Escáner QR</h2>
            <div id="dn-qr-reader" className="dn-qr-reader" />
          </article>

          <article className="dn-scanner-card">
            <h2>Captura manual</h2>
            <label>
              Token del ticket
              <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Pega aquí el token si no puedes usar la cámara" />
            </label>
            <button type="button" disabled={escaneando} onClick={() => void procesar()}>
              {escaneando ? 'Procesando…' : 'Validar ticket'}
            </button>
            {mensaje && <p className="dn-ticket-ok">{mensaje}</p>}
            {error && <p className="dn-ticket-error">{error}</p>}
          </article>
        </div>

        {resultado && (
          <article className="dn-scan-result">
            <h2>Resultado del escaneo</h2>
            <div className="dn-scan-result-grid">
              <div><small>Cita</small><strong>#{resultado.id_cita}</strong></div>
              <div><small>Estado</small><strong>{resultado.estado}</strong></div>
              <div><small>Servicio</small><strong>{resultado.servicio}</strong></div>
              <div><small>Clienta</small><strong>{resultado.cliente}</strong></div>
              <div><small>Manicurista</small><strong>{resultado.empleado}</strong></div>
              <div><small>Asistencia</small><strong>{fechaHora(resultado.llegada_en)}</strong></div>
              <div><small>Inicio real</small><strong>{fechaHora(resultado.inicio_real)}</strong></div>
              <div><small>Programada</small><strong>{fechaHora(resultado.inicio)}</strong></div>
            </div>
            {resultado.ya_iniciada && <p className="dn-ticket-note">La cita ya había iniciado anteriormente. El sistema no reinició el tiempo.</p>}
          </article>
        )}
      </section>
    </main>
  );
}
