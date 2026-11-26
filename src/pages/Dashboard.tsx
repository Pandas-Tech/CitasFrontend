import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import { obtenerResumenDashboard } from '../api/dashboard';
import type { RespuestaDashboard } from '../types/dashboard';
import {
  obtenerPromociones,
  obtenerPromocionesAdmin,
  crearPromocion,
  actualizarPromocion,
  cambiarEstadoPromocion,
  resolverImagenPromocion,
} from '../api/promociones';
import type { NuevaPublicacion, Publicacion, RespuestaPublicaciones } from '../types/promocion';
import logo from '../assets/images/logo-dary-nails.png';
import local from '../assets/images/local-1.jpg';
import '../assets/css/Dashboard.css';

const formularioInicial: NuevaPublicacion = {
  nombre: '',
  tipo_publicacion: 'PROMOCION',
  fecha_inicio: '',
  fecha_fin: '',
  descripcion: '',
  costo: '',
};

const subtitulos: Record<string, string> = {
  ADMIN: 'Administra tu espacio y comparte lo mejor del estudio.',
  EMPLEADO: 'Inspírate con nuestros diseños y conoce las promociones actuales.',
  CLIENTE: 'Descubre lo que tenemos preparado para consentirte.',
};

const fechaCorta = (fecha: string | null): string => {
  if (!fecha) return '';
  const soloFecha = fecha.slice(0, 10);
  const fechaLocal = new Date(`${soloFecha}T12:00:00`);
  return Number.isNaN(fechaLocal.valueOf())
    ? soloFecha
    : fechaLocal.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
};

const precioFormateado = (precio: string | number | null): string | null => {
  if (precio === null || precio === undefined) return null;
  const valor = Number(precio);
  if (!Number.isFinite(valor)) return null;
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(valor);
};

const errorApi = (error: unknown, alternativa: string): string => {
  if (axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string') {
    return error.response.data.mensaje;
  }
  return alternativa;
};

function PublicacionCard({ publicacion, esDiseno }: { publicacion: Publicacion; esDiseno: boolean }) {
  const precio = precioFormateado(publicacion.costo);
  return (
    <article className="dn-publicacion-card">
      <div className="dn-publicacion-media">
        <img
          src={resolverImagenPromocion(publicacion.imagen_url)}
          alt={publicacion.nombre}
          loading="lazy"
          onError={(evento) => {
            evento.currentTarget.onerror = null;
            evento.currentTarget.src = logo;
          }}
        />
        <span className="dn-publicacion-etiqueta">{esDiseno ? 'HECHO EN DARY NAILS' : 'PROMOCIÓN'}</span>
      </div>
      <div className="dn-publicacion-contenido">
        <div className="dn-publicacion-topline">
          <h3>{publicacion.nombre}</h3>
          {precio && <span className="dn-precio">{precio}</span>}
        </div>
        <p>{publicacion.descripcion}</p>
        {!esDiseno && publicacion.fecha_fin && (
          <small>Disponible hasta el {fechaCorta(publicacion.fecha_fin)}</small>
        )}
        {esDiseno && <small>Un diseño realizado con mucho cariño ♡</small>}
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { usuario, logout } = useAuth();
  const esAdmin = usuario?.rol === 'ADMIN';
  const esEmpleado = usuario?.rol === 'EMPLEADO';
  const mostrarResumenOperativo = esAdmin || esEmpleado;
  const [datos, setDatos] = useState<RespuestaPublicaciones>({ promociones: [], disenos: [] });
  const [resumen, setResumen] = useState<RespuestaDashboard | null>(null);
  const [errorResumen, setErrorResumen] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [panelAdmin, setPanelAdmin] = useState(false);
  const [listaAdmin, setListaAdmin] = useState<Publicacion[]>([]);
  const [errorAdmin, setErrorAdmin] = useState('');
  const [mensajeAdmin, setMensajeAdmin] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [formulario, setFormulario] = useState<NuevaPublicacion>(formularioInicial);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState('');
  const [imagenActual, setImagenActual] = useState('');
  const [contadorInput, setContadorInput] = useState(0);

  useEffect(() => {
    if (!archivo) {
      setVistaPrevia('');
      return;
    }
    const url = URL.createObjectURL(archivo);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const cargarPublicaciones = useCallback(async () => {
    try {
      const respuesta = await obtenerPromociones();
      setDatos(respuesta);
      setError('');
    } catch (err: unknown) {
      setError(errorApi(err, 'No pudimos cargar las promociones. Revisa la conexión con el backend.'));
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarPublicacionesAdmin = useCallback(async () => {
    try {
      const respuesta = await obtenerPromocionesAdmin();
      setListaAdmin(respuesta);
      setErrorAdmin('');
    } catch (err: unknown) {
      setErrorAdmin(errorApi(err, 'No se pudieron consultar las publicaciones del administrador.'));
    }
  }, []);

  useEffect(() => {
    void cargarPublicaciones();
  }, [cargarPublicaciones]);

  useEffect(() => {
    // CLIENTE tiene su agenda en un apartado independiente; no pedimos
    // el resumen operativo ni mostramos indicadores duplicados en Inicio.
    if (!mostrarResumenOperativo) {
      setResumen(null);
      setErrorResumen('');
      return;
    }

    let vigente = true;
    const cargarResumen = async () => {
      try {
        const respuesta = await obtenerResumenDashboard();
        if (vigente) {
          setResumen(respuesta);
          setErrorResumen('');
        }
      } catch (err: unknown) {
        if (vigente) setErrorResumen(errorApi(err, 'No se pudo cargar el resumen de citas.'));
      }
    };
    void cargarResumen();
    return () => { vigente = false; };
  }, [mostrarResumenOperativo]);

  useEffect(() => {
    if (panelAdmin && esAdmin) void cargarPublicacionesAdmin();
  }, [panelAdmin, esAdmin, cargarPublicacionesAdmin]);

  if (!usuario) return null;

  const abrirAdministracion = () => {
    setPanelAdmin((actual) => !actual);
    setMensajeAdmin('');
    setErrorAdmin('');
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setFormulario({ ...formularioInicial });
    setArchivo(null);
    setImagenActual('');
    setContadorInput((anterior) => anterior + 1);
  };

  const seleccionarParaEditar = (publicacion: Publicacion) => {
    setEditandoId(publicacion.id_promocion);
    setFormulario({
      nombre: publicacion.nombre,
      tipo_publicacion: publicacion.tipo_publicacion,
      fecha_inicio: publicacion.fecha_inicio?.slice(0, 10) ?? '',
      fecha_fin: publicacion.fecha_fin?.slice(0, 10) ?? '',
      descripcion: publicacion.descripcion,
      costo: publicacion.costo === null ? '' : String(publicacion.costo),
    });
    setImagenActual(publicacion.imagen_url);
    setArchivo(null);
    setContadorInput((anterior) => anterior + 1);
    setMensajeAdmin('');
    document.getElementById('dn-editor-publicacion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const guardarPublicacion = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setProcesando(true);
    setErrorAdmin('');
    setMensajeAdmin('');

    try {
      if (editandoId === null) {
        if (!archivo) {
          setErrorAdmin('Selecciona una fotografía antes de publicar.');
          return;
        }
        await crearPromocion(formulario, archivo);
        setMensajeAdmin('Publicación guardada correctamente.');
      } else {
        await actualizarPromocion(editandoId, formulario, archivo);
        setMensajeAdmin('Publicación actualizada correctamente.');
      }
      limpiarFormulario();
      await Promise.all([cargarPublicaciones(), cargarPublicacionesAdmin()]);
    } catch (err: unknown) {
      setErrorAdmin(errorApi(err, 'No se pudo guardar la publicación.'));
    } finally {
      setProcesando(false);
    }
  };

  const actualizarEstado = async (publicacion: Publicacion) => {
    setProcesando(true);
    setErrorAdmin('');
    setMensajeAdmin('');
    try {
      await cambiarEstadoPromocion(publicacion.id_promocion, publicacion.activo === 1 ? 0 : 1);
      setMensajeAdmin(publicacion.activo === 1 ? 'Publicación ocultada.' : 'Publicación activada.');
      await Promise.all([cargarPublicaciones(), cargarPublicacionesAdmin()]);
    } catch (err: unknown) {
      setErrorAdmin(errorApi(err, 'No se pudo modificar el estado.'));
    } finally {
      setProcesando(false);
    }
  };

  return (
    <main className="dn-dashboard" id="inicio">
      <header className="dn-header">
        <a className="dn-marca" href="#inicio" aria-label="Ir al inicio de Dary Nails">
          <img src={logo} alt="Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </a>
        <nav className="dn-nav" aria-label="Menú principal">
          <a href="#inicio">Inicio</a>
          <Link to="/servicios">Servicios</Link>
          <Link to="/citas">Agenda de citas</Link>
          <a href="#promociones">Promociones</a>
          <a href="#disenos">Diseños</a>
          {esAdmin && <Link to="/gestion">Usuarios · Clientas · Empleados</Link>}
          {esAdmin && <Link to="/configuracion-agenda">Configurar agenda</Link>}
        </nav>
        <div className="dn-cuenta">
          <ThemeToggle />
          <span className="dn-nombre-usuario">{usuario.nombre}</span>
          <button type="button" className="dn-salir" onClick={logout}>Salir</button>
        </div>
      </header>

      <div className="dn-contenedor">
        <section className="dn-hero" aria-label="Bienvenida a Dary Nails">
          <div className="dn-hero-copy">
            <p className="dn-kicker">DARY NAILS · TU ESPACIO DE BELLEZA</p>
            <h1>Un toque de belleza<br /><em>para cada día.</em></h1>
            <p className="dn-hero-descripcion">¡Hola, {usuario.nombre}! {subtitulos[usuario.rol] ?? 'Bienvenida a nuestro estudio.'}</p>
            <div className="dn-hero-acciones">
              <Link className="dn-boton-rosa" to="/citas">
                {esEmpleado ? 'Ver mi agenda' : 'Agendar cita'} <span aria-hidden="true">↗</span>
              </Link>
              <a className="dn-boton-linea" href="#promociones">Ver promociones <span aria-hidden="true">↗</span></a>
              <a className="dn-boton-linea" href="#disenos">Nuestros diseños</a>
              <Link className="dn-boton-linea" to="/servicios">Catálogo de servicios</Link>
              {esAdmin && <Link className="dn-boton-linea" to="/gestion">Gestionar personas</Link>}
              {esAdmin && <Link className="dn-boton-linea" to="/configuracion-agenda">Horarios del equipo</Link>}
            </div>
          </div>
          <div className="dn-hero-foto">
            <img src={local} alt="Interior real del estudio de uñas Dary Nails" />
            <span className="dn-etiqueta-foto">CONOCE NUESTRO ESTUDIO ✿</span>
          </div>
        </section>

        {mostrarResumenOperativo && (
          <>
            <div className="dn-info-strip" aria-label="Resumen de citas">
              <div><small>CITAS DE HOY</small><strong>{resumen?.resumen.citas_hoy ?? '—'}</strong></div>
              <div><small>PRÓXIMAS CITAS</small><strong>{resumen?.resumen.citas_proximas ?? '—'}</strong></div>
              <div><small>POR CONFIRMAR</small><strong>{resumen?.resumen.citas_pendientes ?? '—'}</strong></div>
              <div><small>COMPLETADAS</small><strong>{resumen?.resumen.citas_completadas ?? '—'}</strong></div>
            </div>
            {errorResumen && <p className="dn-alerta" role="alert">{errorResumen}</p>}
          </>
        )}

        {esEmpleado && (
          <section className="dn-proximas">
            <div className="dn-proximas-encabezado">
              <div><p className="dn-kicker">TU AGENDA</p><h2>Mis próximas atenciones</h2></div>
              <span className="dn-proximas-count">{resumen?.proximas_citas.length ?? '—'} en pantalla</span>
            </div>
            {resumen && resumen.proximas_citas.length > 0 ? (
              <div className="dn-citas-lista">
                {resumen.proximas_citas.map((cita) => (
                  <article className="dn-cita" key={cita.id_cita}>
                    <div className="dn-cita-fecha">
                      <strong>{new Date(cita.inicio).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', timeZone: 'America/Mexico_City' })}</strong>
                      <small>{new Date(cita.inicio).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' })}</small>
                    </div>
                    <div className="dn-cita-detalle"><strong>{cita.servicio}</strong><small>{`Clienta: ${cita.cliente}`}</small></div>
                    <span className="dn-cita-estado">{cita.estado}</span>
                  </article>
                ))}
              </div>
            ) : <p className="dn-citas-vacias">{resumen ? 'No hay próximas citas registradas.' : 'Consultando agenda…'}</p>}
          </section>
        )}

        {error && <div className="dn-alerta" role="alert">{error} <button type="button" onClick={() => void cargarPublicaciones()}>Reintentar</button></div>}

        <section className="dn-seccion" id="promociones">
          <div className="dn-seccion-encabezado">
            <div><p className="dn-kicker">CONSENTIRTE ES NUESTRA ESPECIALIDAD</p><h2>Promociones <em>para ti.</em></h2></div>
            <span className="dn-seccion-detalle">{datos.promociones.length} ofertas vigentes</span>
          </div>
          {cargando ? <p className="dn-cargando">Cargando promociones…</p> : datos.promociones.length > 0 ? (
            <div className="dn-cards-grid">
              {datos.promociones.map((publicacion) => <PublicacionCard key={publicacion.id_promocion} publicacion={publicacion} esDiseno={false} />)}
            </div>
          ) : (
            <div className="dn-vacio"><span>✿</span><strong>Próximamente nuevas promociones</strong><p>Vuelve pronto para descubrir nuestras ofertas especiales.</p></div>
          )}
        </section>

        <section className="dn-seccion" id="disenos">
          <div className="dn-seccion-encabezado">
            <div><p className="dn-kicker">INSPIRACIÓN Y CREATIVIDAD</p><h2>Diseños que <em>enamoran.</em></h2></div>
            <span className="dn-seccion-detalle">{datos.disenos.length} diseños publicados</span>
          </div>
          {cargando ? <p className="dn-cargando">Cargando diseños…</p> : datos.disenos.length > 0 ? (
            <div className="dn-cards-grid dn-cards-disenos">
              {datos.disenos.map((publicacion) => <PublicacionCard key={publicacion.id_promocion} publicacion={publicacion} esDiseno />)}
            </div>
          ) : (
            <div className="dn-vacio"><span>♡</span><strong>Pronto mostraremos nuestros trabajos</strong><p>Cuando publiquemos diseños, sus fotografías aparecerán aquí.</p></div>
          )}
        </section>

        {esAdmin && (
          <section className="dn-admin" id="administracion">
            <div className="dn-admin-intro">
              <div><p className="dn-kicker">SOLO ADMINISTRACIÓN</p><h2>Gestiona el contenido</h2><p>Publica ofertas o fotografías de los diseños que realizas.</p></div>
              <button className="dn-boton-rosa" type="button" onClick={abrirAdministracion}>
                {panelAdmin ? 'Cerrar administración' : 'Administrar publicaciones'}
              </button>
            </div>
            {panelAdmin && (
              <div className="dn-admin-panel">
                <form className="dn-formulario" id="dn-editor-publicacion" onSubmit={(evento) => void guardarPublicacion(evento)}>
                  <h3>{editandoId === null ? 'Nueva publicación' : `Editar publicación #${editandoId}`}</h3>
                  <div className="dn-campos-dos">
                    <label>Tipo de publicación
                      <select value={formulario.tipo_publicacion} onChange={(evento) => setFormulario((a) => ({ ...a, tipo_publicacion: evento.target.value as NuevaPublicacion['tipo_publicacion'] }))}>
                        <option value="PROMOCION">Promoción</option>
                        <option value="DISENO">Diseño realizado</option>
                      </select>
                    </label>
                    <label>Nombre
                      <input required minLength={2} maxLength={150} value={formulario.nombre} onChange={(e) => setFormulario((a) => ({ ...a, nombre: e.target.value }))} placeholder="Ej. Diseño floral rosa" />
                    </label>
                  </div>
                  {formulario.tipo_publicacion === 'PROMOCION' && (
                    <div className="dn-campos-dos">
                      <label>Fecha de inicio
                        <input required type="date" value={formulario.fecha_inicio} onChange={(e) => setFormulario((a) => ({ ...a, fecha_inicio: e.target.value }))} />
                      </label>
                      <label>Fecha de fin
                        <input required type="date" min={formulario.fecha_inicio} value={formulario.fecha_fin} onChange={(e) => setFormulario((a) => ({ ...a, fecha_fin: e.target.value }))} />
                      </label>
                    </div>
                  )}
                  <label>Descripción
                    <textarea rows={3} required minLength={3} maxLength={3000} value={formulario.descripcion} onChange={(e) => setFormulario((a) => ({ ...a, descripcion: e.target.value }))} placeholder="Describe tu promoción o el diseño realizado" />
                  </label>
                  <label>Fotografía de la promoción o diseño
                    <input
                      key={contadorInput}
                      type="file"
                      name="imagen"
                      accept="image/jpeg,image/png,image/webp"
                      required={editandoId === null}
                      onChange={(e) => {
                        const foto = e.target.files?.[0] ?? null;
                        if (foto && !['image/jpeg', 'image/png', 'image/webp'].includes(foto.type)) {
                          setErrorAdmin('Elige una imagen JPG, PNG o WebP.');
                          e.target.value = '';
                          return;
                        }
                        if (foto && foto.size > 5 * 1024 * 1024) {
                          setErrorAdmin('La fotografía debe pesar 5 MB o menos.');
                          e.target.value = '';
                          return;
                        }
                        setErrorAdmin('');
                        setArchivo(foto);
                      }}
                    />
                    <small>{editandoId === null ? 'JPG, PNG o WebP · máximo 5 MB. Se guardará en el backend.' : 'Puedes dejar vacío este campo para conservar la imagen actual.'}</small>
                  </label>
                  <label>Costo (MXN) — opcional
                    <input type="number" min="0" step="0.01" inputMode="decimal" value={formulario.costo} onChange={(e) => setFormulario((a) => ({ ...a, costo: e.target.value }))} placeholder="Sin precio definido" />
                  </label>
                  {(vistaPrevia || imagenActual) && (
                    <img
                      className="dn-preview"
                      src={vistaPrevia || resolverImagenPromocion(imagenActual)}
                      alt="Vista previa de la fotografía"
                    />
                  )}
                  <div className="dn-form-acciones">
                    <button className="dn-boton-rosa" type="submit" disabled={procesando}>{procesando ? 'Guardando…' : editandoId === null ? 'Publicar' : 'Guardar cambios'}</button>
                    {editandoId !== null && <button className="dn-boton-linea" type="button" onClick={limpiarFormulario}>Cancelar edición</button>}
                  </div>
                </form>
                <div className="dn-admin-listado">
                  <h3>Publicaciones registradas</h3>
                  <p>Las ofertas fuera de fecha se ocultan solas. Puedes editar u ocultar cualquier publicación.</p>
                  {mensajeAdmin && <p className="dn-exito" role="status">{mensajeAdmin}</p>}
                  {errorAdmin && <p className="dn-alerta" role="alert">{errorAdmin}</p>}
                  {listaAdmin.length === 0 && <p className="dn-sin-items">Aún no hay publicaciones registradas.</p>}
                  {listaAdmin.map((item) => (
                    <div className="dn-admin-item" key={item.id_promocion}>
                      <img src={resolverImagenPromocion(item.imagen_url)} alt="" loading="lazy" onError={(evento) => { evento.currentTarget.onerror = null; evento.currentTarget.src = logo; }} />
                      <div><strong>{item.nombre}</strong><small>{item.tipo_publicacion === 'DISENO' ? 'Diseño' : 'Promoción'} · {item.activo === 1 ? 'Activa' : 'Oculta'}</small></div>
                      <button type="button" disabled={procesando} onClick={() => seleccionarParaEditar(item)}>Editar</button>
                      <button type="button" disabled={procesando} onClick={() => void actualizarEstado(item)}>{item.activo === 1 ? 'Ocultar' : 'Activar'}</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <footer className="dn-footer">DARY NAILS · ESTUDIO DE UÑAS · HECHO CON CARIÑO ♡</footer>
      </div>
    </main>
  );
}
