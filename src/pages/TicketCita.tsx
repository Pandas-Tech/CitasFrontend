import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import logo from '../assets/images/logo-dary-nails.png';
import { obtenerTicketCita, regenerarTicketCita } from '../api/tickets';
import type { TicketCita } from '../types/tickets';
import '../assets/css/Tickets.css';

const ZONA = 'America/Mexico_City';
const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-MX', {
  timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true,
});
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', {
  timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: true,
});
const pesos = (valor: string | number | undefined) =>
  valor == null ? '' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(valor));
const mensajeError = (error: unknown) => axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string'
  ? error.response.data.mensaje
  : 'No se pudo cargar el ticket.';

export default function TicketCita() {
  const { id_cita } = useParams();
  const { usuario, logout } = useAuth();
  const [ticket, setTicket] = useState<TicketCita | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const id = Number(id_cita);

  const cargar = useCallback(async () => {
    if (!Number.isFinite(id) || id <= 0) { setError('Cita inválida.'); setCargando(false); return; }
    setCargando(true);
    try {
      setTicket(await obtenerTicketCita(id));
      setError('');
    } catch (err) { setError(mensajeError(err)); }
    finally { setCargando(false); }
  }, [id]);

  useEffect(() => { void cargar(); }, [cargar]);

  const regenerar = async () => {
    try {
      const nuevo = await regenerarTicketCita(id);
      setTicket(nuevo);
      setMensaje('Ticket regenerado correctamente.');
      setError('');
    } catch (err) { setError(mensajeError(err)); }
  };

  if (!usuario) return null;

  return (
    <main className="dn-ticket-layout">
      <header className="dn-ticket-header">
        <Link className="dn-ticket-brand" to="/citas">
          <img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <div className="dn-ticket-actions-top">
          <ThemeToggle />
          {(usuario.rol === 'ADMIN' || usuario.rol === 'EMPLEADO') && <Link to="/scanner-citas">Escáner QR</Link>}
          <Link to="/citas">← Mis citas</Link>
          <button type="button" onClick={logout}>Salir</button>
        </div>
      </header>

      <section className="dn-ticket-page">
        <div className="dn-ticket-intro">
          <p className="dn-ticket-kicker">DARY NAILS · TICKET DIGITAL</p>
          <h1>Tu cita, <em>lista para escanear.</em></h1>
          <p>Presenta este ticket cuando llegues al estudio para registrar tu asistencia e iniciar la atención.</p>
        </div>

        {mensaje && <p className="dn-ticket-ok">{mensaje}</p>}
        {error && <p className="dn-ticket-error">{error}</p>}
        {cargando ? <p className="dn-ticket-loading">Cargando ticket…</p> : ticket && (
          <div className="dn-ticket-card">
            <div className="dn-ticket-left">
              <div className="dn-ticket-logo-block">
                <img src={logo} alt="Dary Nails" />
                <div>
                  <strong>Dary Nails</strong>
                  <small>Ticket de reservación</small>
                </div>
              </div>
              <div className="dn-ticket-meta">
                <span>Cita #{ticket.cita.id_cita}</span>
                <span>{ticket.cita.estado}</span>
                <span>{ticket.estado_ticket}</span>
              </div>
              <h2>{ticket.cita.servicio}</h2>
              <ul>
                <li><strong>Clienta:</strong> {ticket.cita.cliente}</li>
                <li><strong>Manicurista:</strong> {ticket.cita.empleado}</li>
                <li><strong>Fecha:</strong> {fechaHora(ticket.cita.inicio)}</li>
                <li><strong>Horario:</strong> {hora(ticket.cita.inicio)} a {hora(ticket.cita.fin)}</li>
                {ticket.cita.duracion_formato && <li><strong>Duración:</strong> {ticket.cita.duracion_formato}</li>}
                {ticket.cita.precio_aplicado != null && <li><strong>Costo:</strong> {pesos(ticket.cita.precio_aplicado)}</li>}
              </ul>
              <p className="dn-ticket-note">Presenta este ticket a tu manicurista. El QR valida tu llegada e inicia el conteo real del servicio.</p>
              <div className="dn-ticket-footer-meta">
                <small>Emitido: {fechaHora(ticket.emitido_en)}</small>
                {ticket.usado_en && <small>Escaneado: {fechaHora(ticket.usado_en)}</small>}
              </div>
            </div>
            <div className="dn-ticket-right">
              <div className="dn-ticket-qr-box">
                <QRCodeSVG value={ticket.token_qr} size={220} includeMargin />
              </div>
              <code className="dn-ticket-token">{ticket.token_qr}</code>
              <div className="dn-ticket-buttons">
                <button type="button" onClick={() => window.print()}>Imprimir / Guardar</button>
                {usuario.rol === 'ADMIN' && <button type="button" onClick={regenerar}>Regenerar QR</button>}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
