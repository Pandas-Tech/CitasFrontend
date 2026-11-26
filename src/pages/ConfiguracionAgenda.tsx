import { useEffect, useMemo, useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/images/logo-dary-nails.png';
import {
  obtenerCatalogosAgenda, obtenerAsignaciones, guardarAsignaciones,
  obtenerHorarios, crearHorariosRango, editarHorario, cambiarEstadoHorario,
  obtenerBloqueos, crearBloqueo, eliminarBloqueo, obtenerJornadaEmpleado,
} from '../api/configuracionAgenda';
import type {
  BloqueoAgenda, CatalogosAgenda, DatosHorario, JornadaEmpleado, TurnoJornada, CitaJornada, BloqueoJornada,
  HorarioLaboral,
} from '../types/configuracionAgenda';
import '../assets/css/ConfiguracionAgenda.css';

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const horarioInicial: DatosHorario = { dia_semana: 1, hora_inicio: '09:00', hora_fin: '18:00', activo: 1 };
const bloqueInicial = { inicio: '', fin: '', motivo: '' };
type Pestana = 'servicios' | 'horarios' | 'bloqueos' | 'disponibilidad';

const extraerMensaje = (error: unknown) =>
  axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string'
    ? error.response.data.mensaje
    : 'No se completó la operación. Revisa la conexión con el backend.';

const pesoMoneda = (valor: string | number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(valor));

// La API ya devuelve horas del salón como HH:mm; no convertimos a la zona del navegador.
const aMinutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
const aHora = (minutos: number) => {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
const duracion = (minutos: number) => {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return [horas ? `${horas} h` : '', resto ? `${resto} min` : ''].filter(Boolean).join(' ') || '0 min';
};

type Tramo = {
  inicio: number; fin: number; tipo: 'libre' | 'ocupada' | 'bloqueada';
  cita?: CitaJornada; bloqueo?: BloqueoJornada;
};
type TurnoConTramos = { turno: TurnoJornada; tramos: Tramo[] };

// Se calcula sobre turnos activos; los huecos entre turnos no cuentan como libres.
const armarJornada = (jornada: JornadaEmpleado) => {
  let total = 0; let ocupados = 0; let bloqueados = 0;
  const idsCitas = new Set<number>();
  const turnos: TurnoConTramos[] = jornada.turnos.map((turno) => {
    const inicio = aMinutos(turno.inicio);
    const fin = aMinutos(turno.fin);
    const limites = new Set([inicio, fin]);
    for (const evento of [...jornada.citas, ...jornada.bloqueos]) {
      const desde = Math.max(inicio, aMinutos(evento.inicio));
      const hasta = Math.min(fin, aMinutos(evento.fin));
      if (desde < hasta) { limites.add(desde); limites.add(hasta); }
    }
    const cortes = [...limites].sort((a, b) => a - b);
    const tramos: Tramo[] = [];
    total += fin - inicio;
    for (let i = 0; i < cortes.length - 1; i++) {
      const desde = cortes[i], hasta = cortes[i + 1];
      if (desde >= hasta) continue;
      const cita = jornada.citas.find((c) => aMinutos(c.inicio) < hasta && aMinutos(c.fin) > desde);
      const bloqueo = !cita ? jornada.bloqueos.find((b) => aMinutos(b.inicio) < hasta && aMinutos(b.fin) > desde) : undefined;
      if (cita) { ocupados += hasta - desde; idsCitas.add(cita.id_cita); }
      else if (bloqueo) bloqueados += hasta - desde;
      const tipo = cita ? 'ocupada' : bloqueo ? 'bloqueada' : 'libre';
      const previo = tramos[tramos.length - 1];
      if (previo && previo.tipo === tipo && previo.cita?.id_cita === cita?.id_cita &&
          previo.bloqueo?.id_bloqueo === bloqueo?.id_bloqueo && previo.fin === desde) {
        previo.fin = hasta;
      } else tramos.push({ inicio: desde, fin: hasta, tipo, cita, bloqueo });
    }
    return { turno, tramos };
  });
  return { turnos, total, ocupados, bloqueados, libres: total - ocupados - bloqueados,
    citas: idsCitas.size, porcentaje: total ? Math.round(ocupados * 100 / total) : 0 };
};

const fechaHoySalon = () => {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
};

const fechaLegible = (valor: string) => {
  if (!valor) return '—';
  const [fecha, hora] = valor.split('T');
  return `${fecha} · ${hora?.slice(0, 5) ?? ''}`;
};

export default function ConfiguracionAgenda() {
  const { usuario, logout } = useAuth();
  const [pestana, setPestana] = useState<Pestana>('servicios');
  const [catalogos, setCatalogos] = useState<CatalogosAgenda>({ empleados: [], servicios: [] });
  const [empleadoId, setEmpleadoId] = useState(0);
  const [asignaciones, setAsignaciones] = useState<number[]>([]);
  const [guardadas, setGuardadas] = useState<number[]>([]);
  const [horarios, setHorarios] = useState<HorarioLaboral[]>([]);
  const [bloqueos, setBloqueos] = useState<BloqueoAgenda[]>([]);
  const [formHorario, setFormHorario] = useState<DatosHorario>({ ...horarioInicial });
  const [diaDesde, setDiaDesde] = useState(1);
  const [diaHasta, setDiaHasta] = useState(5);
  const [editandoHorario, setEditandoHorario] = useState<number | null>(null);
  const [formBloqueo, setFormBloqueo] = useState({ ...bloqueInicial });
  const [consultaFecha, setConsultaFecha] = useState(fechaHoySalon);
  const [jornada, setJornada] = useState<JornadaEmpleado | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cargandoEmpleado, setCargandoEmpleado] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let vigente = true;
    obtenerCatalogosAgenda()
      .then((datos) => {
        if (!vigente) return;
        setCatalogos(datos);
        if (datos.empleados.length > 0) setEmpleadoId(datos.empleados[0].id_empleado);
      })
      .catch((err: unknown) => { if (vigente) setError(extraerMensaje(err)); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  useEffect(() => {
    if (!empleadoId) return;
    let vigente = true;
    setCargandoEmpleado(true);
    setError('');
    setMensaje('');
    setJornada(null);
    setEditandoHorario(null);
    setFormHorario({ ...horarioInicial });
    setDiaDesde(1); setDiaHasta(5);
    setFormBloqueo({ ...bloqueInicial });
    Promise.all([obtenerAsignaciones(empleadoId), obtenerHorarios(empleadoId), obtenerBloqueos(empleadoId)])
      .then(([ids, horas, ausencias]) => {
        if (!vigente) return;
        setAsignaciones(ids);
        setGuardadas(ids);
        setHorarios(horas);
        setBloqueos(ausencias);
      })
      .catch((err: unknown) => { if (vigente) setError(extraerMensaje(err)); })
      .finally(() => { if (vigente) setCargandoEmpleado(false); });
    return () => { vigente = false; };
  }, [empleadoId]);

  const nombreEmpleado = useMemo(() => {
    const empleado = catalogos.empleados.find((item) => item.id_empleado === empleadoId);
    return empleado ? `${empleado.nombre} ${empleado.apellido || ''}`.trim() : '';
  }, [empleadoId, catalogos.empleados]);

  const resumenJornada = useMemo(() => jornada ? armarJornada(jornada) : null, [jornada]);

  const cambiosAsignaciones = [...asignaciones].sort((a, b) => a - b).join(',') !==
    [...guardadas].sort((a, b) => a - b).join(',');

  const mostrarExito = (texto: string) => { setError(''); setMensaje(texto); };
  const cambiarPestana = (nueva: Pestana) => { setPestana(nueva); setError(''); setMensaje(''); };

  const marcarServicio = (id: number, seleccionado: boolean) => {
    setAsignaciones((prev) => seleccionado ? [...prev, id] : prev.filter((actual) => actual !== id));
    setMensaje('');
  };

  const guardarServicios = async () => {
    setProcesando(true); setError(''); setMensaje('');
    try {
      const ids = await guardarAsignaciones(empleadoId, asignaciones);
      setGuardadas(ids); setAsignaciones(ids);
      mostrarExito('Servicios de la empleada actualizados.');
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  const guardarHorario = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (formHorario.hora_inicio >= formHorario.hora_fin) {
      setError('La hora de salida debe ser posterior a la entrada.'); return;
    }
    if (editandoHorario === null && diaDesde > diaHasta) {
      setError('El día inicial no puede ser posterior al día final.'); return;
    }
    setProcesando(true); setError(''); setMensaje('');
    try {
      let resultadoRango = null;
      if (editandoHorario === null) {
        resultadoRango = await crearHorariosRango(empleadoId, {
          dia_desde: diaDesde, dia_hasta: diaHasta,
          hora_inicio: formHorario.hora_inicio, hora_fin: formHorario.hora_fin,
        });
      } else {
        await editarHorario(editandoHorario, formHorario);
      }
      setHorarios(await obtenerHorarios(empleadoId));
      setFormHorario({ ...horarioInicial }); setEditandoHorario(null);
      if (resultadoRango) {
        mostrarExito(`${resultadoRango.creados} turno(s) registrado(s). ${resultadoRango.omitidos} ya existía(n) y se omitieron.`);
      } else {
        mostrarExito('Turno actualizado.');
      }
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  const editarTurno = (turno: HorarioLaboral) => {
    setEditandoHorario(turno.id_horario);
    setFormHorario({ dia_semana: turno.dia_semana, hora_inicio: turno.hora_inicio,
      hora_fin: turno.hora_fin, activo: turno.activo });
    setError(''); setMensaje('');
    document.getElementById('ca-form-turno')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const alternarHorario = async (turno: HorarioLaboral) => {
    const nuevo = turno.activo === 1 ? 0 : 1;
    if (!window.confirm(`¿${nuevo ? 'Activar' : 'Pausar'} el turno de ${dias[turno.dia_semana - 1]}?`)) return;
    setProcesando(true); setError(''); setMensaje('');
    try {
      await cambiarEstadoHorario(turno.id_horario, nuevo);
      setHorarios(await obtenerHorarios(empleadoId));
      mostrarExito(nuevo ? 'Turno activado.' : 'Turno pausado.');
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  const guardarBloqueo = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!formBloqueo.inicio || !formBloqueo.fin || formBloqueo.fin <= formBloqueo.inicio ||
        formBloqueo.motivo.trim().length < 3) {
      setError('Revisa el periodo y el motivo del bloqueo.'); return;
    }
    setProcesando(true); setError(''); setMensaje('');
    try {
      await crearBloqueo(empleadoId, formBloqueo);
      setBloqueos(await obtenerBloqueos(empleadoId));
      setFormBloqueo({ ...bloqueInicial });
      mostrarExito('Periodo no disponible registrado.');
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  const quitarBloqueo = async (idBloqueo: number) => {
    if (!window.confirm('¿Quitar este bloqueo? El horario podría volver a estar disponible.')) return;
    setProcesando(true); setError(''); setMensaje('');
    try {
      await eliminarBloqueo(idBloqueo);
      setBloqueos(await obtenerBloqueos(empleadoId));
      mostrarExito('Bloqueo eliminado.');
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  const consultarJornada = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setProcesando(true); setError(''); setMensaje(''); setJornada(null);
    try {
      setJornada(await obtenerJornadaEmpleado(empleadoId, consultaFecha));
    } catch (err: unknown) { setError(extraerMensaje(err)); }
    finally { setProcesando(false); }
  };

  if (usuario?.rol !== 'ADMIN') return null;

  return (
    <main className="ca-pagina">
      <header className="ca-header">
        <Link to="/dashboard" className="ca-marca">
          <img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <nav className="ca-header-nav" aria-label="Navegación">
          <ThemeToggle />
          <Link to="/dashboard" className="ca-nav-link">← Dashboard</Link>
          <Link to="/gestion" className="ca-nav-link">Equipo</Link>
          <Link to="/servicios" className="ca-nav-link">Servicios</Link>
          <button className="ca-nav-link" type="button" onClick={logout}>Salir</button>
        </nav>
      </header>

      <div className="ca-contenedor">
        <div className="ca-intro">
          <p className="ca-kicker">ADMINISTRACIÓN · CONFIGURACIÓN</p>
          <h1>La agenda de <em>tu equipo.</em></h1>
          <p>Asigna tratamientos, organiza jornadas y bloquea días no disponibles antes de habilitar las reservas.</p>
        </div>

        <section className="ca-tarjeta ca-empleado-selector">
          <label htmlFor="ca-empleado">Empleada que vamos a configurar</label>
          <select id="ca-empleado" value={empleadoId} disabled={cargando || procesando || !catalogos.empleados.length}
            onChange={(evento) => setEmpleadoId(Number(evento.target.value))}>
            {catalogos.empleados.length === 0 && <option value={0}>Sin empleados activos</option>}
            {catalogos.empleados.map((e) => (
              <option key={e.id_empleado} value={e.id_empleado}>
                {e.nombre} {e.apellido || ''} · #{e.id_empleado}
              </option>
            ))}
          </select>
          <span className="ca-ayuda">Cada empleada tiene sus propios horarios y servicios. Los cambios afectan la disponibilidad para reservar.</span>
        </section>

        {error && <div className="ca-aviso ca-error" role="alert">{error}</div>}
        {mensaje && <div className="ca-aviso ca-exito" role="status">{mensaje}</div>}

        {cargando || cargandoEmpleado ? (
          <div className="ca-tarjeta ca-vacio">Consultando configuración…</div>
        ) : !empleadoId ? (
          <div className="ca-tarjeta ca-vacio">Primero registra una empleada activa en Gestión → Empleados.</div>
        ) : (
          <>
            <div className="ca-pestanas" role="group" aria-label="Apartados de configuración">
              <button type="button" className={pestana === 'servicios' ? 'ca-activa' : ''}
                onClick={() => cambiarPestana('servicios')}>✿ Servicios</button>
              <button type="button" className={pestana === 'horarios' ? 'ca-activa' : ''}
                onClick={() => cambiarPestana('horarios')}>◷ Horarios</button>
              <button type="button" className={pestana === 'bloqueos' ? 'ca-activa' : ''}
                onClick={() => cambiarPestana('bloqueos')}>⊘ Bloqueos</button>
              <button type="button" className={pestana === 'disponibilidad' ? 'ca-activa' : ''}
                onClick={() => cambiarPestana('disponibilidad')}>▦ Disponibilidad</button>
            </div>

            {pestana === 'servicios' && (
              <section className="ca-tarjeta">
                <div className="ca-seccion-head">
                  <div><p className="ca-kicker">SERVICIOS ASIGNADOS</p><h2>¿Qué realiza {nombreEmpleado}?</h2></div>
                  <span className="ca-chip">{asignaciones.length} seleccionados</span>
                </div>
                <p className="ca-texto">Marca los servicios que esta empleada puede atender. Solo aparecen servicios activos.</p>
                {catalogos.servicios.length ? (
                  <div className="ca-servicios-grid">
                    {catalogos.servicios.map((servicio) => (
                      <label className="ca-servicio" key={servicio.id_servicio}>
                        <input type="checkbox" checked={asignaciones.includes(servicio.id_servicio)}
                          disabled={procesando}
                          onChange={(e) => marcarServicio(servicio.id_servicio, e.target.checked)} />
                        <span><strong>{servicio.descripcion}</strong><small>
                          {servicio.duracion_formato} · {pesoMoneda(servicio.precio)}</small></span>
                      </label>
                    ))}
                  </div>
                ) : <p className="ca-vacio">Aún no hay servicios activos. Créalos desde el catálogo.</p>}
                <div className="ca-acciones">
                  <button className="ca-boton" type="button" onClick={() => void guardarServicios()}
                    disabled={procesando || !cambiosAsignaciones}>Guardar asignaciones</button>
                  <button className="ca-boton-linea" type="button" disabled={!cambiosAsignaciones || procesando}
                    onClick={() => setAsignaciones(guardadas)}>Descartar cambios</button>
                </div>
              </section>
            )}

            {pestana === 'horarios' && (
              <div className="ca-dos-columnas">
                <form id="ca-form-turno" className="ca-tarjeta" onSubmit={(e) => { void guardarHorario(e); }}>
                  <p className="ca-kicker">JORNADA SEMANAL</p>
                  <h2>{editandoHorario === null ? 'Agregar turnos por rango' : 'Editar turno'}</h2>
                  {editandoHorario === null ? (
                    <>
                      <div className="ca-fila ca-rango-dias">
                        <div><label htmlFor="ca-dia-desde">Desde</label>
                          <select id="ca-dia-desde" value={diaDesde}
                            onChange={(e) => setDiaDesde(Number(e.target.value))}>
                            {dias.map((dia, i) => <option key={dia} value={i + 1}>{dia}</option>)}
                          </select></div>
                        <div><label htmlFor="ca-dia-hasta">Hasta</label>
                          <select id="ca-dia-hasta" value={diaHasta}
                            onChange={(e) => setDiaHasta(Number(e.target.value))}>
                            {dias.map((dia, i) => <option key={dia} value={i + 1}>{dia}</option>)}
                          </select></div>
                      </div>
                      <p className="ca-rango-resumen">
                        {diaDesde <= diaHasta
                          ? `Se aplicará cada semana de ${dias[diaDesde - 1]} a ${dias[diaHasta - 1]} (${diaHasta - diaDesde + 1} día(s)).`
                          : 'Selecciona un día final igual o posterior al inicial.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <label htmlFor="ca-dia">Día de la semana</label>
                      <select id="ca-dia" value={formHorario.dia_semana}
                        onChange={(e) => setFormHorario((f) => ({ ...f, dia_semana: Number(e.target.value) }))}>
                        {dias.map((dia, i) => <option key={dia} value={i + 1}>{dia}</option>)}
                      </select>
                    </>
                  )}
                  <div className="ca-fila">
                    <div><label htmlFor="ca-inicio">Entrada</label>
                      <input id="ca-inicio" type="time" required value={formHorario.hora_inicio}
                        onChange={(e) => setFormHorario((f) => ({ ...f, hora_inicio: e.target.value }))} /></div>
                    <div><label htmlFor="ca-fin">Salida</label>
                      <input id="ca-fin" type="time" required value={formHorario.hora_fin}
                        onChange={(e) => setFormHorario((f) => ({ ...f, hora_fin: e.target.value }))} /></div>
                  </div>
                  {editandoHorario !== null && (
                    <div><label htmlFor="ca-estado">Estado</label>
                      <select id="ca-estado" value={formHorario.activo}
                        onChange={(e) => setFormHorario((f) => ({ ...f, activo: Number(e.target.value) }))}>
                        <option value={1}>Activo</option><option value={0}>Pausado</option>
                      </select></div>
                  )}
                  <p className="ca-ayuda">Para un solo día, selecciona el mismo en Desde y Hasta. Para descansos, registra dos rangos: 09:00–13:00 y 14:00–18:00. Los turnos idénticos activos se omiten; si uno se cruza con otro diferente, no se crea ningún turno del rango.</p>
                  <div className="ca-acciones">
                    <button className="ca-boton" type="submit" disabled={procesando}>
                      {procesando ? 'Guardando…' : editandoHorario === null ? 'Agregar rango de turnos' : 'Guardar turno'}</button>
                    {editandoHorario !== null && (
                      <button className="ca-boton-linea" type="button" onClick={() => {
                        setEditandoHorario(null); setFormHorario({ ...horarioInicial });
                      }}>Cancelar edición</button>
                    )}
                  </div>
                </form>
                <section className="ca-tarjeta">
                  <p className="ca-kicker">TURNOS CONFIGURADOS</p><h2>Horario de {nombreEmpleado}</h2>
                  <div className="ca-lista">
                    {!horarios.length && <p className="ca-vacio">Todavía no has configurado horarios.</p>}
                    {horarios.map((turno) => (
                      <article className={turno.activo ? 'ca-item' : 'ca-item ca-inactivo'} key={turno.id_horario}>
                        <div><strong>{dias[turno.dia_semana - 1]}</strong>
                          <small>{turno.hora_inicio} a {turno.hora_fin} · {turno.activo ? 'Activo' : 'Pausado'}</small></div>
                        <div className="ca-item-acciones">
                          <button type="button" className="ca-mini" disabled={procesando} onClick={() => editarTurno(turno)}>Editar</button>
                          <button type="button" className="ca-mini" disabled={procesando}
                            onClick={() => void alternarHorario(turno)}>
                            {turno.activo ? 'Pausar' : 'Activar'}</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {pestana === 'bloqueos' && (
              <div className="ca-dos-columnas">
                <form className="ca-tarjeta" onSubmit={(e) => { void guardarBloqueo(e); }}>
                  <p className="ca-kicker">VACACIONES · PERMISOS</p><h2>Agregar bloqueo</h2>
                  <label htmlFor="ca-bloque-inicio">Desde</label>
                  <input id="ca-bloque-inicio" type="datetime-local" required value={formBloqueo.inicio}
                    onChange={(e) => setFormBloqueo((f) => ({ ...f, inicio: e.target.value }))} />
                  <label htmlFor="ca-bloque-fin">Hasta</label>
                  <input id="ca-bloque-fin" type="datetime-local" required value={formBloqueo.fin}
                    onChange={(e) => setFormBloqueo((f) => ({ ...f, fin: e.target.value }))} />
                  <label htmlFor="ca-bloque-motivo">Motivo</label>
                  <input id="ca-bloque-motivo" type="text" maxLength={255} required
                    placeholder="Ej. Vacaciones, permiso, mantenimiento…" value={formBloqueo.motivo}
                    onChange={(e) => setFormBloqueo((f) => ({ ...f, motivo: e.target.value }))} />
                  <p className="ca-ayuda">Las fechas y horas corresponden al horario del salón ({'America/Mexico_City'}). Una cita futura existente impide crear el bloqueo.</p>
                  <button className="ca-boton" type="submit" disabled={procesando}>Bloquear periodo</button>
                </form>
                <section className="ca-tarjeta">
                  <p className="ca-kicker">FECHAS NO DISPONIBLES</p><h2>Bloqueos registrados</h2>
                  <div className="ca-lista">
                    {!bloqueos.length && <p className="ca-vacio">No hay periodos bloqueados.</p>}
                    {bloqueos.map((b) => (
                      <article className="ca-item" key={b.id_bloqueo}>
                        <div><strong>{b.motivo}</strong>
                          <small>{fechaLegible(b.inicio_local)} → {fechaLegible(b.fin_local)}</small></div>
                        <button className="ca-mini" type="button" disabled={procesando}
                          onClick={() => void quitarBloqueo(b.id_bloqueo)}>Quitar</button>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {pestana === 'disponibilidad' && (
              <section className="ca-tarjeta">
                <p className="ca-kicker">OCUPACIÓN Y DISPONIBILIDAD POR EMPLEADA</p>
                <h2>Jornada de {nombreEmpleado}</h2>
                <p className="ca-texto">Consulta todas las citas de la empleada, sin seleccionar un servicio.
                  Pasa el cursor sobre una franja (o tócala para enfocarla) y verás el servicio reservado.
                </p>
                <form className="ca-consulta ca-consulta-jornada" onSubmit={(e) => { void consultarJornada(e); }}>
                  <div><label htmlFor="ca-consulta-fecha">Fecha</label>
                    <input id="ca-consulta-fecha" type="date" required value={consultaFecha}
                      onChange={(e) => { setConsultaFecha(e.target.value); setJornada(null); }} /></div>
                  <button className="ca-boton" type="submit" disabled={procesando}>
                    {procesando ? 'Consultando…' : 'Consultar jornada'}
                  </button>
                </form>
                {resumenJornada && (
                  <div className="ca-resultados ca-jornada-resultados">
                    <div className="ca-jornada-metricas">
                      <div><small>Jornada laboral</small><strong>{duracion(resumenJornada.total)}</strong></div>
                      <div><small>Reservado</small><strong>{duracion(resumenJornada.ocupados)}</strong></div>
                      <div><small>Libre</small><strong>{duracion(resumenJornada.libres)}</strong></div>
                      <div><small>Bloqueado</small><strong>{duracion(resumenJornada.bloqueados)}</strong></div>
                      <div><small>Ocupación por citas</small><strong>{resumenJornada.porcentaje}%</strong></div>
                      <div><small>Citas</small><strong>{resumenJornada.citas}</strong></div>
                    </div>
                    <div className="ca-jornada-leyenda">
                      <span><i className="ca-leyenda-libre" /> Libre</span>
                      <span><i className="ca-leyenda-ocupada" /> Reservada</span>
                      <span><i className="ca-leyenda-bloqueada" /> Bloqueada</span>
                    </div>
                    {resumenJornada.turnos.length === 0 ? (
                      <p className="ca-vacio">Esta empleada no tiene turno activo en la fecha seleccionada.</p>
                    ) : (
                      <div className="ca-jornada-turnos">
                        {resumenJornada.turnos.map(({ turno, tramos }) => (
                          <div className="ca-jornada-turno" key={turno.id_horario}>
                            <div className="ca-jornada-turno-head">
                              <strong>{turno.inicio} – {turno.fin}</strong>
                              <small>Turno laboral</small>
                            </div>
                            <div className="ca-jornada-barra">
                              {tramos.map((tramo) => {
                                const titulo = tramo.cita
                                  ? `Cita #${tramo.cita.id_cita} · ${tramo.cita.servicio} · ${tramo.cita.estado} · ${aHora(tramo.inicio)}–${aHora(tramo.fin)}`
                                  : tramo.bloqueo
                                  ? `Bloqueo: ${tramo.bloqueo.motivo} · ${aHora(tramo.inicio)}–${aHora(tramo.fin)}`
                                  : `Disponible · ${aHora(tramo.inicio)}–${aHora(tramo.fin)}`;
                                return (
                                  <div className={`ca-jornada-tramo ca-jornada-${tramo.tipo}`}
                                    key={`${turno.id_horario}-${tramo.inicio}-${tramo.fin}`}
                                    style={{ flexGrow: tramo.fin - tramo.inicio }}
                                    tabIndex={0} title={titulo} aria-label={titulo}>
                                    {tramo.fin - tramo.inicio >= 45 && (
                                      <span className="ca-jornada-tramo-label">
                                        {tramo.cita?.servicio ?? (tramo.bloqueo ? 'Bloqueado' : 'Libre')}
                                      </span>
                                    )}
                                    <span className="ca-jornada-tooltip" aria-hidden="true">
                                      <strong>{tramo.cita?.servicio ?? (tramo.bloqueo ? 'Horario bloqueado' : 'Disponible')}</strong>
                                      <small>{aHora(tramo.inicio)} – {aHora(tramo.fin)}</small>
                                      {tramo.cita && <small>{tramo.cita.estado} · Cita #{tramo.cita.id_cita}</small>}
                                      {tramo.bloqueo && <small>{tramo.bloqueo.motivo}</small>}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="ca-jornada-eje"><span>{turno.inicio}</span><span>{turno.fin}</span></div>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="ca-ayuda">Los espacios libres se calculan dentro de los turnos activos, descontando citas y bloqueos.
                      Los huecos entre turnos no cuentan como tiempo disponible.
                    </p>
                  </div>
                )}
              </section>
            )}
          </>
        )}
        <footer className="ca-footer">DARY NAILS · HORARIOS Y DISPONIBILIDAD · HECHO CON CARIÑO ♡</footer>
      </div>
    </main>
  );
}
