import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import logo from '../assets/images/logo-dary-nails.png';
import {
  obtenerCatalogoCitas, obtenerEmpleadasCita, obtenerClientesCita,
  obtenerHorariosCita, obtenerMisCitas, crearCita, cancelarCita,
  reprogramarCita, confirmarCita,
} from '../api/citas';
import type {
  ServicioCita, EmpleadaCita, ClienteCita, HorarioCita, Cita,
} from '../types/citas';
import '../assets/css/Citas.css';
import '../assets/css/Tickets.css';

const ZONA = 'America/Mexico_City'; // Debe coincidir con agenda.fn_zona_horaria().
const formatoFecha = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
});
function fechaLocal(date = new Date()): string {
  const partes = formatoFecha.formatToParts(date);
  const valor = (tipo: string) => partes.find((x) => x.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}
function sumarDias(fecha: string, dias: number): string {
  const date = new Date(`${fecha}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dias);
  return date.toISOString().slice(0, 10);
}
const horaVisible = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', {
  timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: true,
});
const fechaVisible = (iso: string) => new Date(iso).toLocaleDateString('es-MX', {
  timeZone: ZONA, weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
});
const pesos = (valor: string | number) => new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', maximumFractionDigits: 2,
}).format(Number(valor));
const mensajeError = (error: unknown) => axios.isAxiosError(error) &&
  typeof error.response?.data?.mensaje === 'string'
  ? error.response.data.mensaje
  : 'No se pudo completar la operación. Comprueba tu conexión.';

export default function Citas() {
  const { usuario, logout } = useAuth();
  const esAdmin = usuario?.rol === 'ADMIN';
  const esEmpleado = usuario?.rol === 'EMPLEADO';
  const puedeReservar = esAdmin || usuario?.rol === 'CLIENTE';
  const [pestana, setPestana] = useState<'reservar' | 'agenda'>(
    usuario?.rol === 'EMPLEADO' ? 'agenda' : 'reservar',
  );

  const [servicios, setServicios] = useState<ServicioCita[]>([]);
  const [empleadas, setEmpleadas] = useState<EmpleadaCita[]>([]);
  const [clientes, setClientes] = useState<ClienteCita[]>([]);
  const [buscarCliente, setBuscarCliente] = useState('');
  const [idCliente, setIdCliente] = useState(0);
  const [idServicio, setIdServicio] = useState(0);
  const [idEmpleada, setIdEmpleada] = useState(0);
  const [fecha, setFecha] = useState(fechaLocal);
  const [horarios, setHorarios] = useState<HorarioCita[]>([]);
  const [horaElegida, setHoraElegida] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [cargandoHorarios, setCargandoHorarios] = useState(false);
  const [editando, setEditando] = useState<Cita | null>(null);

  const [desde, setDesde] = useState(() => sumarDias(fechaLocal(), -7));
  const [hasta, setHasta] = useState(() => sumarDias(fechaLocal(), 45));
  const [citas, setCitas] = useState<Cita[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cancelandoId, setCancelandoId] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const servicioElegido = servicios.find((s) => s.id_servicio === idServicio);
  const empleadaElegida = empleadas.find((e) => e.id_empleado === idEmpleada);
  const horarioElegido = horarios.find((h) => h.inicio === horaElegida);
  const citaPuedeCambiar = (c: Cita) => ['PENDIENTE', 'CONFIRMADA'].includes(c.estado) &&
    new Date(c.inicio).getTime() > Date.now();

  const cargarAgenda = useCallback(async () => {
    if (!desde || !hasta || desde > hasta) {
      setError('Revisa el rango de fechas.');
      return;
    }
    setCargando(true);
    try {
      const lista = await obtenerMisCitas(desde, hasta);
      setCitas(lista);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setCargando(false);
    }
  }, [desde, hasta]);

  useEffect(() => {
    if (!usuario) return;
    let vivo = true;
    obtenerCatalogoCitas()
      .then((lista) => { if (vivo) setServicios(lista); })
      .catch((err: unknown) => { if (vivo) setError(mensajeError(err)); });
    return () => { vivo = false; };
  }, [usuario]);

  useEffect(() => {
    if (!usuario) return;
    void cargarAgenda();
  }, [usuario, cargarAgenda]);

  useEffect(() => {
    if (!esAdmin) return;
    let vivo = true;
    obtenerClientesCita(buscarCliente.trim())
      .then((lista) => { if (vivo) setClientes(lista); })
      .catch((err: unknown) => { if (vivo) setError(mensajeError(err)); });
    return () => { vivo = false; };
  }, [esAdmin, buscarCliente]);

  useEffect(() => {
    let vivo = true;
    if (!idServicio) { setEmpleadas([]); return; }
    obtenerEmpleadasCita(idServicio)
      .then((lista) => { if (vivo) setEmpleadas(lista); })
      .catch((err: unknown) => { if (vivo) setError(mensajeError(err)); });
    return () => { vivo = false; };
  }, [idServicio]);

  useEffect(() => {
    let vivo = true;
    setHorarios([]);
    setHoraElegida('');
    if (!idServicio || !idEmpleada || !fecha) return;
    setCargandoHorarios(true);
    obtenerHorariosCita(idEmpleada, idServicio, fecha)
      .then((lista) => { if (vivo) setHorarios(lista); })
      .catch((err: unknown) => { if (vivo) setError(mensajeError(err)); })
      .finally(() => { if (vivo) setCargandoHorarios(false); });
    return () => { vivo = false; };
  }, [idServicio, idEmpleada, fecha]);

  // Los horarios se devuelven cronológicamente; se muestra el primer grupo por la mañana.
  const horariosPorTurno = useMemo(() => ({
    manana: horarios.filter((h) => Number(new Intl.DateTimeFormat('en-US', {
      timeZone: ZONA, hour: '2-digit', hour12: false,
    }).format(new Date(h.inicio))) < 12),
    tarde: horarios.filter((h) => Number(new Intl.DateTimeFormat('en-US', {
      timeZone: ZONA, hour: '2-digit', hour12: false,
    }).format(new Date(h.inicio))) >= 12),
  }), [horarios]);

  const iniciarReprogramacion = (cita: Cita) => {
    setEditando(cita);
    setIdServicio(cita.id_servicio);
    setIdEmpleada(cita.id_empleado);
    setFecha(fechaLocal(new Date(cita.inicio)));
    setHoraElegida('');
    setError(''); setExito('');
    setPestana('reservar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const limpiarFormulario = () => {
    setEditando(null);
    setIdServicio(0); setIdEmpleada(0); setHoraElegida('');
    setFecha(fechaLocal()); setObservaciones('');
  };

  const guardarReservacion = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setError(''); setExito('');
    if (!horarioElegido || !idEmpleada || !idServicio || (esAdmin && !idCliente && !editando)) {
      setError('Selecciona clienta, servicio, empleada y horario disponible.');
      return;
    }
    setGuardando(true);
    try {
      if (editando) {
        await reprogramarCita(editando.id_cita, horarioElegido.inicio, idEmpleada);
        setExito(`Cita #${editando.id_cita} reprogramada.`);
      } else {
        const registrada = await crearCita({
          ...(esAdmin ? { id_cliente: idCliente } : {}),
          id_servicio: idServicio,
          id_empleado: idEmpleada,
          inicio: horarioElegido.inicio,
          observaciones: observaciones.trim() || null,
        });
        setExito(`¡Reservación #${registrada.id_cita} creada! Está pendiente de confirmación.`);
      }
      limpiarFormulario();
      setPestana('agenda');
      await cargarAgenda();
    } catch (err) { setError(mensajeError(err)); }
    finally { setGuardando(false); }
  };

  const ejecutarCancelacion = async (id: number) => {
    if (motivo.trim().length < 3) { setError('Escribe el motivo de cancelación.'); return; }
    setGuardando(true); setError(''); setExito('');
    try {
      await cancelarCita(id, motivo.trim());
      setExito(`Cita #${id} cancelada.`);
      setCancelandoId(null); setMotivo('');
      await cargarAgenda();
    } catch (err) { setError(mensajeError(err)); }
    finally { setGuardando(false); }
  };

  const ejecutarConfirmacion = async (id: number) => {
    setGuardando(true); setError(''); setExito('');
    try {
      await confirmarCita(id);
      setExito(`Cita #${id} confirmada.`);
      await cargarAgenda();
    } catch (err) { setError(mensajeError(err)); }
    finally { setGuardando(false); }
  };

  if (!usuario) return null;
  return (
    <div className="rs-pagina">
      <header className="rs-header">
        <Link className="rs-marca" to="/dashboard">
          <img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <nav className="rs-nav" aria-label="Navegación de reservaciones">
          <ThemeToggle />
          <Link to="/dashboard">← Dashboard</Link>
          {esAdmin && <Link to="/configuracion-agenda">Equipo</Link>}
          {(esAdmin || esEmpleado) && <Link to="/rendimiento">Rendimiento</Link>}
          {(esAdmin || esEmpleado) && <Link to="/scanner-citas">Escáner QR</Link>}
          <button type="button" onClick={logout}>Salir</button>
        </nav>
      </header>

      <main className="rs-contenedor">
        <div className="rs-intro">
          <p className="rs-eyebrow">DARY NAILS · RESERVACIONES</p>
          <h1>{esAdmin ? 'La agenda de tu ' : esEmpleado ? 'Tus próximas ' : 'Tu próximo momento de '}
            <em>{esAdmin ? 'estudio.' : esEmpleado ? 'atenciones.' : 'belleza.'}</em></h1>
          <p>{esAdmin ? 'Reserva para tus clientas y organiza las citas del estudio.'
            : esEmpleado ? 'Consulta las citas que tienes asignadas y confírmalas.'
              : 'Elige tu servicio favorito, tu manicurista y el horario que mejor te acomode.'}</p>
        </div>

        <div className="rs-tabs" role="group" aria-label="Secciones de citas">
          {puedeReservar && <button type="button" className={pestana === 'reservar' ? 'activo' : ''}
            onClick={() => { setPestana('reservar'); setError(''); }}>
            ✦ {editando ? 'Reprogramar cita' : 'Agendar cita'}
          </button>}
          <button type="button" className={pestana === 'agenda' ? 'activo' : ''}
            onClick={() => { setPestana('agenda'); setError(''); }}>▦ {esAdmin ? 'Todas las citas' : 'Mis citas'}</button>
        </div>

        {error && <div className="rs-alerta" role="alert">{error}</div>}
        {exito && <div className="rs-exito" role="status">{exito}</div>}

        {pestana === 'reservar' && puedeReservar && (
          <form className="rs-panel rs-reserva" onSubmit={guardarReservacion}>
            <div className="rs-panel-encabezado">
              <p className="rs-eyebrow">{editando ? `REPROGRAMAR #${editando.id_cita}` : 'NUEVA RESERVACIÓN'}</p>
              <h2>{editando ? 'Selecciona un horario nuevo' : 'Reserva tu cita'}</h2>
              <p>{editando ? 'El servicio original se conserva. Puedes cambiar la manicurista y la fecha.'
                : 'El precio y la duración se guardarán automáticamente cuando confirmes.'}</p>
            </div>
            {esAdmin && !editando && (
              <div className="rs-campo rs-campo-ancho">
                <label htmlFor="rs-buscar-cliente">Buscar clienta registrada</label>
                <input id="rs-buscar-cliente" placeholder="Nombre o teléfono" value={buscarCliente}
                  onChange={(e) => { setBuscarCliente(e.target.value); setIdCliente(0); }} />
                <select aria-label="Clienta" value={idCliente} required
                  onChange={(e) => setIdCliente(Number(e.target.value))}>
                  <option value={0}>Selecciona una clienta</option>
                  {clientes.map((cl) => <option key={cl.id_cliente} value={cl.id_cliente}>
                    {cl.nombre} {cl.apellido || ''} {cl.telefono ? `· ${cl.telefono}` : ''}
                  </option>)}
                </select>
                <small>¿No aparece? Regístrala primero en Gestión de Personas.</small>
              </div>
            )}
            <div className="rs-grid-form">
              <div className="rs-campo">
                <label htmlFor="rs-servicio">Servicio</label>
                <select id="rs-servicio" value={idServicio} required disabled={!!editando}
                  onChange={(e) => { setIdServicio(Number(e.target.value)); setIdEmpleada(0); }}>
                  <option value={0}>Seleccionar servicio</option>
                  {servicios.map((s) => <option value={s.id_servicio} key={s.id_servicio}>
                    {s.descripcion} · {s.duracion_formato}
                  </option>)}
                </select>
              </div>
              <div className="rs-campo">
                <label htmlFor="rs-empleada">Manicurista</label>
                <select id="rs-empleada" value={idEmpleada} required disabled={!idServicio}
                  onChange={(e) => setIdEmpleada(Number(e.target.value))}>
                  <option value={0}>Seleccionar manicurista</option>
                  {empleadas.map((e) => <option key={e.id_empleado} value={e.id_empleado}>
                    {e.nombre} {e.apellido || ''}
                  </option>)}
                </select>
              </div>
              <div className="rs-campo">
                <label htmlFor="rs-fecha">Fecha</label>
                <input id="rs-fecha" type="date" value={fecha} min={fechaLocal()}
                  onChange={(e) => setFecha(e.target.value)} required />
              </div>
              <div className="rs-tarifa">
                <span>Duración y costo</span>
                <strong>{servicioElegido?.duracion_formato || '—'}</strong>
                <b>{servicioElegido ? pesos(servicioElegido.precio) : 'Selecciona un servicio'}</b>
              </div>
            </div>
            <div className="rs-horarios">
              <h3>Horarios disponibles</h3>
              <p>Se muestran únicamente los espacios en los que cabe el servicio completo.</p>
              {cargandoHorarios ? <p className="rs-ayuda">Consultando disponibilidad...</p>
                : !idServicio || !idEmpleada ? <p className="rs-ayuda">Selecciona un servicio y una manicurista.</p>
                  : horarios.length === 0 ? <div className="rs-sin-horarios">No hay horarios libres para esta fecha. Prueba otro día.</div>
                    : <>
                      {([['Mañana', horariosPorTurno.manana], ['Tarde', horariosPorTurno.tarde]] as const).map(([titulo, lista]) =>
                        lista.length > 0 && <div key={titulo} className="rs-grupo-hora">
                          <h4>{titulo}</h4>
                          <div className="rs-grid-horas">
                            {lista.map((h) => <button key={h.inicio} type="button"
                              className={horaElegida === h.inicio ? 'elegido' : ''}
                              aria-pressed={horaElegida === h.inicio}
                              onClick={() => setHoraElegida(h.inicio)}>
                              {horaVisible(h.inicio)}<small>– {horaVisible(h.fin)}</small>
                            </button>)}
                          </div>
                        </div>)}
                    </>}
            </div>
            {!editando && <div className="rs-campo rs-observaciones">
              <label htmlFor="rs-observaciones">Observaciones (opcional)</label>
              <textarea id="rs-observaciones" maxLength={300} rows={3}
                value={observaciones} onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ej. Deseo un diseño sencillo" />
            </div>}
            <div className="rs-resumen">
              <div><small>SELECCIÓN</small><strong>{servicioElegido?.descripcion || 'Elige un servicio'}</strong>
                <span>{empleadaElegida ? `${empleadaElegida.nombre} ${empleadaElegida.apellido || ''}` : 'Manicurista por elegir'}</span></div>
              <div><small>FECHA Y HORA</small><strong>{horarioElegido ? fechaVisible(horarioElegido.inicio) : 'Por seleccionar'}</strong>
                <span>{horarioElegido ? horaVisible(horarioElegido.inicio) : '—'}</span></div>
            </div>
            <div className="rs-acciones">
              <button className="rs-principal" type="submit" disabled={guardando || !horarioElegido}>
                {guardando ? 'Guardando...' : editando ? 'Confirmar nuevo horario' : 'Solicitar cita'}
              </button>
              {editando && <button type="button" className="rs-secundario" onClick={limpiarFormulario}>Salir de reprogramación</button>}
            </div>
            <p className="rs-ayuda">Al reservar recibirás un ticket QR. Al escanearlo el día de tu cita, la manicurista confirma tu llegada e inicia el servicio.</p>
          </form>
        )}

        {pestana === 'agenda' && <section className="rs-panel rs-listado">
          <div className="rs-panel-encabezado">
            <p className="rs-eyebrow">{esAdmin ? 'ADMINISTRACIÓN' : 'TU AGENDA'}</p>
            <h2>{esAdmin ? 'Agenda del estudio' : 'Mis citas registradas'}</h2>
            <p>{esAdmin ? 'Consulta todas las reservaciones y confirma las pendientes.'
              : esEmpleado ? 'Estas son las citas que tienes asignadas.'
                : 'Consulta, cancela o reprograma tus próximas citas.'}</p>
          </div>
          <div className="rs-filtros">
            <label>Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
            <label>Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
            <button type="button" onClick={() => void cargarAgenda()} disabled={cargando}>Actualizar</button>
            <span>{citas.length} citas en el periodo</span>
          </div>
          {cargando ? <p className="rs-ayuda">Consultando citas...</p> : citas.length === 0
            ? <div className="rs-sin-horarios">Todavía no hay citas en el periodo seleccionado.</div>
            : <div className="rs-lista-citas">
              {citas.map((cita) => <article className="rs-cita" key={cita.id_cita}>
                <div className="rs-cita-informacion">
                  <div className="rs-cita-id"><span>CITA #{cita.id_cita}</span>
                    <span className={`rs-estado rs-${cita.estado.toLowerCase()}`}>{cita.estado.replace('_', ' ')}</span></div>
                  <h3>{cita.servicio}</h3>
                  <p>📅 {fechaVisible(cita.inicio)} · {horaVisible(cita.inicio)} a {horaVisible(cita.fin)}</p>
                  <p>💅 {cita.empleado} · {cita.duracion_formato} · {pesos(cita.precio_aplicado)}</p>
                  {esAdmin && <p>👤 Clienta: {cita.cliente}</p>}
                  {cita.motivo_cancelacion && <p>Motivo: {cita.motivo_cancelacion}</p>}
                </div>
                <div className="rs-cita-botones">
                  {cita.estado === 'PENDIENTE' && (esAdmin || esEmpleado) &&
                    <button type="button" disabled={guardando} onClick={() => void ejecutarConfirmacion(cita.id_cita)}>Confirmar</button>}
                  {['PENDIENTE', 'CONFIRMADA', 'EN_PROCESO', 'COMPLETADA'].includes(cita.estado) &&
                    <Link className="rs-cita-ticket" to={`/tickets/cita/${cita.id_cita}`}>🎟 Ver ticket QR</Link>}
                  {puedeReservar && citaPuedeCambiar(cita) && <>
                    <button type="button" disabled={guardando} onClick={() => iniciarReprogramacion(cita)}>Reprogramar</button>
                    <button type="button" disabled={guardando} onClick={() => {
                      setCancelandoId(cita.id_cita); setMotivo(''); setError('');
                    }}>Cancelar</button>
                  </>}
                  {cancelandoId === cita.id_cita && <div className="rs-cancelacion">
                    <label htmlFor={`rs-motivo-${cita.id_cita}`}>Motivo de cancelación</label>
                    <input id={`rs-motivo-${cita.id_cita}`} maxLength={300} value={motivo}
                      onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. No podré asistir" />
                    <button type="button" disabled={guardando || motivo.trim().length < 3}
                      onClick={() => void ejecutarCancelacion(cita.id_cita)}>Confirmar cancelación</button>
                    <button type="button" onClick={() => setCancelandoId(null)}>Volver</button>
                  </div>}
                </div>
              </article>)}
            </div>}
        </section>}
      </main>
      <footer className="rs-footer">DARY NAILS · CADA CITA ES UN MOMENTO PARA TI ♡</footer>
    </div>
  );
}
