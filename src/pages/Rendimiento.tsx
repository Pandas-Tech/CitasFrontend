import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, Navigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/images/logo-dary-nails.png';
import {
  obtenerEmpleadasRendimiento, obtenerCargaRendimiento,
  obtenerCitasRendimiento, registrarAccionRendimiento,
} from '../api/rendimiento';
import type { CargaDia, CitaRendimiento, EmpleadaRendimiento } from '../types/rendimiento';
import '../assets/css/Rendimiento.css';

const ZONA = 'America/Mexico_City';
const fechaLocalHoy = () => {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const leer = (clave: string) => p.find((x) => x.type === clave)?.value || '';
  return `${leer('year')}-${leer('month')}-${leer('day')}`;
};
const minutosATexto = (total: number) => {
  const m = Math.max(0, Math.round(Number(total) || 0));
  const h = Math.floor(m / 60);
  return [h ? `${h} h` : '', m % 60 ? `${m % 60} min` : ''].filter(Boolean).join(' ') || '0 min';
};
const mostrarHora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', {
  timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: true,
});
const mensajeError = (error: unknown) => axios.isAxiosError(error)
  ? error.response?.data?.mensaje || 'No se pudo conectar con el servidor.'
  : 'No fue posible consultar el rendimiento.';
const porcentaje = (n: number, d: number) => d > 0 ? Math.round(n / d * 100) : 0;
const numero = (n: string | number | null | undefined) => Number(n ?? 0);

interface GrupoEmpleado {
  id: number;
  nombre: string;
  dias: CargaDia[];
  jornada: number;
  reservado: number;
  bloqueado: number;
  libre: number;
  citas: number;
  completadas: number;
  enEspera: number;
  mediciones: number;
  desviacion: number | null;
}

export default function Rendimiento() {
  const { usuario, logout } = useAuth();
  const esAdmin = usuario?.rol === 'ADMIN';
  const [empleadas, setEmpleadas] = useState<EmpleadaRendimiento[]>([]);
  const [empleadoId, setEmpleadoId] = useState(0);
  const [desde, setDesde] = useState(fechaLocalHoy);
  const [hasta, setHasta] = useState(fechaLocalHoy);
  const [fechaAtencion, setFechaAtencion] = useState(fechaLocalHoy);
  const [pestana, setPestana] = useState<'carga' | 'atenciones'>('carga');
  const [dias, setDias] = useState<CargaDia[]>([]);
  const [citas, setCitas] = useState<CitaRendimiento[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardandoId, setGuardandoId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [ahora, setAhora] = useState(Date.now());

  useEffect(() => {
    if (!['ADMIN', 'EMPLEADO'].includes(usuario?.rol ?? '')) return;
    let vigente = true;
    obtenerEmpleadasRendimiento()
      .then((lista) => {
        if (!vigente) return;
        setEmpleadas(lista);
        if (!esAdmin && lista.length === 1) setEmpleadoId(lista[0].id_empleado);
      })
      .catch((err: unknown) => { if (vigente) setError(mensajeError(err)); });
    return () => { vigente = false; };
  }, [esAdmin, usuario?.rol]);

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const cargar = async () => {
    if (desde > hasta) { setError('La fecha inicial debe ser anterior o igual a la final.'); return; }
    const diasDiferencia = (Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 86400000;
    if (!Number.isFinite(diasDiferencia) || diasDiferencia > 31) {
      setError('Elige un rango máximo de 32 días.'); return;
    }
    setCargando(true); setError(''); setExito('');
    try {
      const [carga, lista] = await Promise.all([
        obtenerCargaRendimiento(desde, hasta, empleadoId || null),
        obtenerCitasRendimiento(fechaAtencion, empleadoId || null),
      ]);
      setDias(carga); setCitas(lista);
    } catch (err: unknown) { setError(mensajeError(err)); }
    finally { setCargando(false); }
  };

  useEffect(() => {
    let vigente = true;
    if (!empleadas.length) return;
    Promise.all([
      obtenerCargaRendimiento(desde, hasta, empleadoId || null),
      obtenerCitasRendimiento(fechaAtencion, empleadoId || null),
    ]).then(([carga, lista]) => {
      if (!vigente) return;
      setDias(carga); setCitas(lista);
    }).catch((err: unknown) => { if (vigente) setError(mensajeError(err)); });
    return () => { vigente = false; };
    // Carga inicial; las siguientes consultas se hacen al pulsar Consultar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empleadas]);

  const grupos = useMemo<GrupoEmpleado[]>(() => {
    const mapa = new Map<number, GrupoEmpleado>();
    dias.forEach((d) => {
      let g = mapa.get(d.id_empleado);
      if (!g) {
        g = { id: d.id_empleado, nombre: d.empleado, dias: [], jornada: 0, reservado: 0,
              bloqueado: 0, libre: 0, citas: 0, completadas: 0, enEspera: 0,
              mediciones: 0, desviacion: null };
        mapa.set(d.id_empleado, g);
      }
      g.dias.push(d);
      g.jornada += numero(d.minutos_jornada);
      g.reservado += numero(d.minutos_reservados);
      g.bloqueado += numero(d.minutos_bloqueados);
      g.libre += numero(d.minutos_libres);
      g.citas += numero(d.citas_programadas);
      g.completadas += numero(d.citas_completadas);
      g.enEspera += numero(d.clientas_en_espera);
      g.mediciones += numero(d.citas_con_medicion);
    });
    for (const g of mapa.values()) {
      if (g.mediciones) {
        g.desviacion = Math.round(10 * g.dias.reduce((acc, d) => acc +
          numero(d.desviacion_promedio_minutos) * numero(d.citas_con_medicion), 0) / g.mediciones) / 10;
      }
    }
    return [...mapa.values()];
  }, [dias]);
  const total = useMemo(() => grupos.reduce((a, g) => ({
    jornada: a.jornada + g.jornada, reservado: a.reservado + g.reservado,
    bloqueado: a.bloqueado + g.bloqueado, libre: a.libre + g.libre,
    citas: a.citas + g.citas, completadas: a.completadas + g.completadas,
    enEspera: a.enEspera + g.enEspera,
  }), { jornada: 0, reservado: 0, bloqueado: 0, libre: 0, citas: 0, completadas: 0, enEspera: 0 }), [grupos]);
  const capacidad = Math.max(0, total.jornada - total.bloqueado);

  const registrarAccion = async (id: number, tipo: 'llegada' | 'iniciar' | 'finalizar') => {
    const texto = tipo === 'finalizar' ? 'finalizar' : tipo === 'iniciar' ? 'iniciar' : 'registrar la llegada';
    if (!window.confirm(`¿Confirmas ${texto} de la cita #${id}?`)) return;
    setGuardandoId(id); setError(''); setExito('');
    try {
      await registrarAccionRendimiento(id, tipo);
      const [lista, carga] = await Promise.all([
        obtenerCitasRendimiento(fechaAtencion, empleadoId || null),
        obtenerCargaRendimiento(desde, hasta, empleadoId || null),
      ]);
      setCitas(lista); setDias(carga); setExito(`Cita #${id}: operación registrada.`);
    } catch (err: unknown) { setError(mensajeError(err)); }
    finally { setGuardandoId(null); }
  };

  if (usuario?.rol !== 'ADMIN' && usuario?.rol !== 'EMPLEADO') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="rd-pagina">
      <header className="rd-header">
        <Link className="rd-marca" to="/dashboard"><img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span></Link>
        <nav className="rd-nav" aria-label="Navegación">
          <ThemeToggle />
          <Link to="/dashboard">← Dashboard</Link>
          {esAdmin && <Link to="/configuracion-agenda">Configurar agenda</Link>}
          <button type="button" onClick={logout}>Salir</button>
        </nav>
      </header>

      <main className="rd-contenedor">
        <p className="rd-kicker">CONTROL OPERATIVO · DARY NAILS</p>
        <h1>Disponibilidad y <em>rendimiento.</em></h1>
        <p className="rd-lead">Revisa la carga laboral de cada manicurista y mide sus tiempos reales de atención.</p>

        <section className="rd-filtros" aria-label="Filtros del módulo">
          <div className="rd-campo"><label htmlFor="rd-empleado">Manicurista</label>
            <select id="rd-empleado" value={empleadoId} onChange={(e) => setEmpleadoId(Number(e.target.value))}>
              {esAdmin && <option value={0}>Todas las manicuristas</option>}
              {empleadas.map((e) => <option key={e.id_empleado} value={e.id_empleado}>{e.nombre}</option>)}
            </select></div>
          <div className="rd-campo"><label htmlFor="rd-desde">Desde</label>
            <input id="rd-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></div>
          <div className="rd-campo"><label htmlFor="rd-hasta">Hasta</label>
            <input id="rd-hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></div>
          <button className="rd-primario" type="button" onClick={cargar} disabled={cargando || empleadas.length === 0}>
            {cargando ? 'Consultando…' : 'Consultar carga'}
          </button>
        </section>
        {error && <p role="alert" className="rd-alerta rd-error">{error}</p>}
        {exito && <p role="status" className="rd-alerta rd-exito">{exito}</p>}

        <div className="rd-tabs" role="tablist" aria-label="Vista de rendimiento">
          <button type="button" role="tab" aria-selected={pestana === 'carga'} className={pestana === 'carga' ? 'activo' : ''} onClick={() => setPestana('carga')}>Carga y disponibilidad</button>
          <button type="button" role="tab" aria-selected={pestana === 'atenciones'} className={pestana === 'atenciones' ? 'activo' : ''} onClick={() => setPestana('atenciones')}>Atenciones y tiempos</button>
        </div>

        {pestana === 'carga' ? <>
          <div className="rd-kpis">
            <article><small>Jornada configurada</small><strong>{minutosATexto(total.jornada)}</strong></article>
            <article><small>Tiempo reservado</small><strong>{minutosATexto(total.reservado)}</strong></article>
            <article><small>Tiempo disponible</small><strong>{minutosATexto(total.libre)}</strong></article>
            <article><small>Ocupación de agenda</small><strong>{capacidad ? `${Math.round(total.reservado / capacidad * 100)}%` : '—'}</strong></article>
            <article><small>Clientas en espera</small><strong>{total.enEspera}</strong></article>
            <article><small>Servicios completados</small><strong>{total.completadas}</strong></article>
          </div>
          <section className="rd-panel">
            <div className="rd-panel-head"><div><p className="rd-kicker">POR MANICURISTA</p><h2>Distribución de la jornada</h2></div>
              <span className="rd-muted">Reservado · Bloqueado · Libre</span></div>
            {grupos.length === 0 ? <p className="rd-vacio">No hay información para el período seleccionado.</p> :
              grupos.map((g) => {
                const max = g.jornada || 1;
                return <div className="rd-carga" key={g.id}>
                  <div className="rd-carga-titulo"><strong>{g.nombre}</strong><span>{g.citas} citas · {g.completadas} completadas</span></div>
                  <div className="rd-barra" aria-label={`Reservado ${minutosATexto(g.reservado)}, bloqueado ${minutosATexto(g.bloqueado)}, libre ${minutosATexto(g.libre)}`}>
                    <div className="rd-reservado" style={{ width: `${Math.min(100, porcentaje(g.reservado, max))}%` }} />
                    <div className="rd-bloqueado" style={{ width: `${Math.min(100, porcentaje(g.bloqueado, max))}%` }} />
                    <div className="rd-libre" style={{ flexGrow: 1 }} />
                  </div>
                  <div className="rd-barra-pie"><span>Reservado: {minutosATexto(g.reservado)}</span>
                    <span>Bloqueado: {minutosATexto(g.bloqueado)}</span>
                    <span>Libre: {minutosATexto(g.libre)}</span>
                    <span>Desviación real: {g.desviacion === null ? 'Sin mediciones' : `${g.desviacion > 0 ? '+' : ''}${g.desviacion} min`}</span></div>
                </div>;
              })}
            <p className="rd-nota">La ocupación mide tiempo reservado respecto de la jornada descontando bloqueos; no mide por sí sola calidad o productividad. Si no hay citas con inicio y fin reales, la desviación aparece sin mediciones.</p>
          </section>
          <section className="rd-panel">
            <div className="rd-panel-head"><h2>Detalle por día</h2><span className="rd-muted">{desde} a {hasta}</span></div>
            <div className="rd-tabla-scroll"><table className="rd-tabla"><thead><tr>
              <th>Día</th><th>Manicurista</th><th>Jornada</th><th>Reservado</th><th>Libre</th><th>Citas</th><th>Ocupación</th>
            </tr></thead><tbody>
              {dias.map((d) => <tr key={`${d.fecha}-${d.id_empleado}`}>
                <td>{d.fecha}</td><td>{d.empleado}</td><td>{minutosATexto(d.minutos_jornada)}</td>
                <td>{minutosATexto(d.minutos_reservados)}</td><td>{minutosATexto(d.minutos_libres)}</td>
                <td>{d.citas_programadas}</td><td>{d.ocupacion_pct === null ? '—' : `${d.ocupacion_pct}%`}</td>
              </tr>)}
            </tbody></table></div>
          </section>
        </> : <section className="rd-panel">
          <div className="rd-panel-head"><div><p className="rd-kicker">ATENCIÓN EN ESTUDIO</p><h2>Citas y tiempos reales</h2></div>
            <div className="rd-campo"><label htmlFor="rd-dia-atencion">Fecha de atención</label>
              <input id="rd-dia-atencion" type="date" value={fechaAtencion} onChange={(e) => setFechaAtencion(e.target.value)} /></div>
          </div>
          <p className="rd-nota">Primero confirma una cita desde tu agenda. Al llegar la clienta registra su llegada, después inicia el servicio y finalízalo al terminar. El cronómetro utiliza la hora de inicio guardada en PostgreSQL.</p>
          {citas.length === 0 ? <p className="rd-vacio">No hay citas para esa fecha. Presiona «Consultar carga» después de cambiar la fecha.</p> :
            <div className="rd-citas">
              {citas.map((cita) => {
                const enProceso = cita.estado === 'EN_PROCESO' && !!cita.inicio_real;
                const elapsed = cita.inicio_real ? (ahora - new Date(cita.inicio_real).getTime()) / 60000 : 0;
                return <article key={cita.id_cita} className="rd-cita">
                  <div className="rd-cita-info"><div className="rd-cita-arriba"><strong>{cita.clienta}</strong><span className="rd-estado">{cita.estado.replace('_', ' ')}</span></div>
                    <p>{cita.servicio} · {cita.empleado}</p><small>Programada: {mostrarHora(cita.inicio)}–{mostrarHora(cita.fin)} · {minutosATexto(cita.minutos_estimados)}</small>
                    <div className="rd-tiempos">
                      <span>Llegada: {cita.llegada_en ? mostrarHora(cita.llegada_en) : 'Pendiente'}</span>
                      <span>Inicio real: {cita.inicio_real ? mostrarHora(cita.inicio_real) : '—'}</span>
                      <span>Fin real: {cita.fin_real ? mostrarHora(cita.fin_real) : '—'}</span>
                      <span>Duración: {cita.minutos_reales !== null ? minutosATexto(cita.minutos_reales) : enProceso ? `${minutosATexto(elapsed)} en curso` : 'Sin medir'}</span>
                      {cita.desviacion_minutos !== null && <span>Diferencia: {cita.desviacion_minutos > 0 ? '+' : ''}{cita.desviacion_minutos} min</span>}
                      {cita.espera_minutos !== null && <span>Espera: {minutosATexto(cita.espera_minutos)}</span>}
                      {cita.retraso_inicio_minutos !== null && <span>Retraso de inicio: {minutosATexto(cita.retraso_inicio_minutos)}</span>}
                    </div>
                  </div>
                  <div className="rd-cita-acciones">
                    {cita.estado === 'CONFIRMADA' && !cita.llegada_en && <button disabled={guardandoId !== null} onClick={() => registrarAccion(cita.id_cita, 'llegada')}>Registrar llegada</button>}
                    {cita.estado === 'CONFIRMADA' && <button className="rd-primario" disabled={guardandoId !== null} onClick={() => registrarAccion(cita.id_cita, 'iniciar')}>Iniciar servicio</button>}
                    {cita.estado === 'EN_PROCESO' && <button className="rd-primario" disabled={guardandoId !== null} onClick={() => registrarAccion(cita.id_cita, 'finalizar')}>Finalizar servicio</button>}
                  </div>
                </article>;
              })}
            </div>}
        </section>}
        <footer className="rd-footer">DARY NAILS · DISPONIBILIDAD Y RENDIMIENTO · HECHO CON CARIÑO ♡</footer>
      </main>
    </div>
  );
}
