import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import logo from '../assets/images/logo-dary-nails.png';
import tulipanesArriba from '../assets/images/tulipanes-superiores-original.png';
import tulipanesIzquierda from '../assets/images/tulipanes-inferiores-izq.png';
import tulipanesDerecha from '../assets/images/tulipanes-inferiores-der.png';
import manoOriginal from '../assets/images/mano-original-ticket.png';
import { obtenerTicketCita } from '../api/tickets';
import type { TicketCita as DatosTicket } from '../types/tickets';
import '../assets/css/TicketFloral.css';

// Misma zona horaria que la agenda actual.
const ZONA = 'America/Mexico_City';

const fechaVisible = (fecha: string) => new Date(fecha).toLocaleDateString('es-MX', {
  timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
});
const horaVisible = (fecha: string) => new Date(fecha).toLocaleTimeString('es-MX', {
  timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: true,
});
const precioVisible = (precio: string | number | null | undefined): string => {
  if (precio == null || precio === '') return '—';
  const valor = Number(precio);
  if (!Number.isFinite(valor)) return '—';
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN',
  }).format(valor);
};
const errorApi = (error: unknown) => axios.isAxiosError(error) &&
  typeof error.response?.data?.mensaje === 'string'
  ? error.response.data.mensaje
  : 'No se pudo consultar el ticket. Comprueba la conexión.';

type Icono = 'usuario' | 'esmalte' | 'calendario' | 'reloj' | 'duracion' | 'precio' | 'manicurista';
function IconoTicket({ tipo }: { tipo: Icono }) {
  const comun = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const dibujos: Record<Icono, ReactNode> = {
    usuario: <><circle cx="12" cy="8" r="3.4" /><path d="M5 21v-2.2a7 7 0 0 1 14 0V21H5Z" /></>,
    esmalte: <><rect x="8" y="9" width="8" height="12" rx="2"/><path d="M10 9V4h4v5M10 4V2h4v2M10.5 15l1.3 1.2 2.7-3"/></>,
    calendario: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m3 0h3m-9 4h3"/></>,
    reloj: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></>,
    duracion: <><path d="M7 3h10M7 21h10M8 3v4l4 5-4 5v4m8-18v4l-4 5 4 5v4"/></>,
    precio: <><path d="M3 4h11l7 8-9 9-9-9V4Z"/><circle cx="8" cy="9" r="1.2"/></>,
    manicurista: <><path d="M5 21V9c0-1 1-2 2-2s2 1 2 2V5a2 2 0 0 1 4 0v4-3a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v4c0 4-3 6-7 6H5Z"/></>,
  };
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...comun}>{dibujos[tipo]}</svg>;
}

function DatoTicket({ icono, etiqueta, valor }: { icono: Icono; etiqueta: string; valor: ReactNode }) {
  return (
    <div className="tf-dato">
      <dt><span className="tf-dato-icono"><IconoTicket tipo={icono}/></span><span>{etiqueta}</span></dt>
      <dd>{valor}</dd>
    </div>
  );
}

const nombresEstado: Record<string, string> = {
  PENDIENTE: 'Pendiente', CONFIRMADA: 'Confirmada', EN_PROCESO: 'En proceso',
  COMPLETADA: 'Completada', CANCELADA: 'Cancelada', NO_ASISTIO: 'No asistió',
};
const claseEstado = (estado: string) => ['PENDIENTE', 'CONFIRMADA', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA', 'NO_ASISTIO'].includes(estado)
  ? estado.toLowerCase() : 'otro';

export default function TicketCita() {
  const { id_cita } = useParams<{ id_cita: string }>();
  const { usuario, logout } = useAuth();
  const [ticket, setTicket] = useState<DatosTicket | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let vigente = true;
    const id = Number(id_cita);
    if (!Number.isSafeInteger(id) || id < 1) {
      setError('Identificador de cita inválido.');
      setCargando(false);
      return;
    }
    setTicket(null);
    setCargando(true);
    obtenerTicketCita(id)
      .then((datos) => {
        if (vigente) { setTicket(datos); setError(''); }
      })
      .catch((err: unknown) => { if (vigente) setError(errorApi(err)); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [id_cita]);

  if (!usuario) return null;
  const estado = String(ticket?.cita.estado ?? 'PENDIENTE').toUpperCase();
  const qrVigente = Boolean(ticket && ticket.activo === 1 &&
    !['CANCELADA', 'COMPLETADA', 'NO_ASISTIO'].includes(estado));

  return (
    <div className="tf-pagina">
      <header className="tf-header">
        <Link to="/dashboard" className="tf-nav-marca">
          <img src={logo} alt="" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <nav className="tf-nav" aria-label="Navegación de ticket">
          <ThemeToggle />
          <Link to="/citas">← Mis citas</Link>
          {(usuario.rol === 'ADMIN' || usuario.rol === 'EMPLEADO') &&
            <Link to="/scanner-citas">Escáner QR</Link>}
          <button type="button" onClick={logout}>Salir</button>
        </nav>
      </header>

      <main className="tf-contenedor">
        <div className="tf-intro">
          <span className="tf-eyebrow">DARY NAILS · TICKET DIGITAL</span>
          <h1>Tu cita, <em>tu momento especial.</em></h1>
          <p>Un pequeño detalle para tu día de belleza. Presenta tu código QR en el estudio.</p>
        </div>

        {cargando && <p className="tf-aviso" role="status">Preparando tu ticket con mucho cariño…</p>}
        {error && <p className="tf-error" role="alert">{error}</p>}

        {!cargando && ticket && (
          <>
            <article className="tf-ticket" aria-label={`Ticket digital de la cita ${ticket.cita.id_cita}`}>
              {/* Los elementos decorativos proceden del diseño ORIGINAL aprobado. */}
              <img className="tf-decoracion tf-flores-arriba" src={tulipanesArriba} alt="" aria-hidden="true" />
              <img className="tf-decoracion tf-mano-original" src={manoOriginal} alt="" aria-hidden="true" />
              <img className="tf-decoracion tf-flores-abajo-izq" src={tulipanesIzquierda} alt="" aria-hidden="true" />
              <img className="tf-decoracion tf-flores-abajo-der" src={tulipanesDerecha} alt="" aria-hidden="true" />
              <span className="tf-muesca tf-muesca-izq" aria-hidden="true" />
              <span className="tf-muesca tf-muesca-der" aria-hidden="true" />
              <div className="tf-ticket-interior">
                <div className="tf-logo-centro">
                  <svg className="tf-flor-logo" viewBox="0 0 64 56" fill="none" aria-hidden="true">
                    <path d="M32 47C17 35 14 24 21 13c8-9 16-1 11 16 0-19 10-26 18-17 8 10-2 23-18 35Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/>
                    <path d="M32 49c-3-17-9-26-24-33 2 17 12 31 24 33Zm0 0c5-17 12-28 25-33-1 18-11 29-25 33Z" stroke="currentColor" strokeWidth="2.1"/>
                    <path d="M32 47v8" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  <strong>Dary Nails</strong>
                  <small><i />ESTUDIO DE UÑAS<i /></small>
                </div>

                <div className="tf-cintillo">
                  <svg viewBox="0 0 28 28" width="27" height="27" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="6" width="22" height="19" rx="2" /><path d="M3 11h22M9 3v6M19 3v6m-8 10 2 2 5-5" />
                  </svg>
                  <span>Ticket de Cita</span>
                </div>

                <div className="tf-estados">
                  <span className="tf-numero">Cita #{ticket.cita.id_cita}</span>
                  <span className="tf-separador" aria-hidden="true" />
                  <span className={`tf-estado tf-estado-${claseEstado(estado)}`}>
                    <span className="tf-estado-simbolo" aria-hidden="true">{estado === 'CONFIRMADA' ? '✓' : estado === 'PENDIENTE' ? '◷' : estado === 'EN_PROCESO' ? '♥' : '✦'}</span>
                    {nombresEstado[estado] ?? estado.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="tf-contenido">
                  <dl className="tf-datos">
                    <DatoTicket icono="usuario" etiqueta="Cliente" valor={ticket.cita.cliente} />
                    <DatoTicket icono="esmalte" etiqueta="Servicio" valor={ticket.cita.servicio} />
                    <DatoTicket icono="calendario" etiqueta="Fecha" valor={fechaVisible(ticket.cita.inicio)} />
                    <DatoTicket icono="reloj" etiqueta="Horario" valor={`${horaVisible(ticket.cita.inicio)} – ${horaVisible(ticket.cita.fin)}`} />
                    <DatoTicket icono="duracion" etiqueta="Duración" valor={ticket.cita.duracion_formato || '—'} />
                    <DatoTicket icono="precio" etiqueta="Costo" valor={precioVisible(ticket.cita.precio_aplicado)} />
                  </dl>

                  <section className="tf-panel-qr" aria-label="Código QR de la cita">
                    <div className="tf-flor-qr" aria-hidden="true">
                      <svg viewBox="0 0 50 44" fill="none"><path d="M25 39C11 26 7 18 14 9c8-7 13 0 11 14 1-15 7-21 15-14 7 9-2 20-15 30Z" stroke="currentColor" strokeWidth="2"/><path d="M25 40V25M25 40c-9-9-14-12-21-12 2 9 10 13 21 12Zm0 0c8-10 15-13 21-12-2 9-10 13-21 12Z" stroke="currentColor" strokeWidth="1.8"/></svg>
                    </div>
                    <div className="tf-qr-recuadro">
                      {qrVigente
                        ? <QRCodeSVG value={ticket.token_qr} size={220} bgColor="#ffffff" fgColor="#111111" includeMargin level="M" />
                        : <p className="tf-qr-inactivo">Este ticket ya no está habilitado para iniciar una atención.</p>}
                    </div>
                    <div className="tf-instruccion">
                      <svg viewBox="0 0 32 32" width="31" height="31" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 3H5a2 2 0 0 0-2 2v6m18-8h6a2 2 0 0 1 2 2v6M3 21v6a2 2 0 0 0 2 2h6m18-8v6a2 2 0 0 1-2 2h-6M8 16h16" /></svg>
                      <p>{ticket.usado_en ? 'Tu asistencia ya quedó registrada. ¡Gracias por venir!' : 'Presenta este código QR al llegar al estudio para registrar tu asistencia e iniciar tu atención.'}</p>
                    </div>
                    {qrVigente && <details className="tf-codigo-manual">
                      <summary>Mostrar código manual</summary>
                      <code>{ticket.token_qr}</code>
                      <button type="button" onClick={async () => {
                        try { await navigator.clipboard.writeText(ticket.token_qr); setCopiado(true); }
                        catch { setCopiado(false); }
                      }}>{copiado ? 'Copiado ✓' : 'Copiar código'}</button>
                    </details>}
                  </section>
                </div>

                <div className="tf-punteado" aria-hidden="true" />
                <div className="tf-despedida"><span className="tf-rayita" />¡Te esperamos!<span aria-hidden="true">♡</span><span className="tf-rayita" /></div>
                {ticket.usado_en && <p className="tf-uso">Atención iniciada el {fechaVisible(ticket.usado_en)} a las {horaVisible(ticket.usado_en)}.</p>}
              </div>
              <div className="tf-borde-ondas" aria-hidden="true" />
            </article>
            <div className="tf-botones">
              <button type="button" onClick={() => window.print()}>Imprimir / Guardar PDF</button>
              <Link to="/citas">Volver a mis citas</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
