import { useEffect, useMemo, useState, type FormEvent } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import {
  obtenerServicios, obtenerServiciosAdmin, crearServicio,
  editarServicio, cambiarEstadoServicio,
} from '../api/servicios';
import type { DatosServicio, Servicio } from '../types/servicio';
import logo from '../assets/images/logo-dary-nails.png';
import '../assets/css/Servicios.css';

interface FormularioServicio {
  descripcion: string;
  horas: string;
  minutos: string;
  precio: string;
}

const formularioVacio: FormularioServicio = {
  descripcion: '', horas: '0', minutos: '45', precio: '',
};

const formatoPrecio = (precio: string | number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(precio));

const mensajeError = (error: unknown, predeterminado: string) => {
  if (axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string') {
    return error.response.data.mensaje;
  }
  return predeterminado;
};

const validarFormulario = (formulario: FormularioServicio): DatosServicio | string => {
  const descripcion = formulario.descripcion.trim();
  if (descripcion.length < 2 || descripcion.length > 500) {
    return 'La descripción debe tener entre 2 y 500 caracteres.';
  }
  if (!/^\d+$/.test(formulario.horas) || !/^\d+$/.test(formulario.minutos)) {
    return 'Indica las horas y los minutos del servicio.';
  }
  const horas = Number(formulario.horas);
  const minutos = Number(formulario.minutos);
  if (horas > 8 || minutos > 59) {
    return 'Utiliza entre 0 y 8 horas, y entre 0 y 59 minutos.';
  }
  const duracion_minutos = horas * 60 + minutos;
  if (duracion_minutos < 5 || duracion_minutos > 480) {
    return 'La duración debe estar entre 5 minutos y 8 horas.';
  }
  const precio = formulario.precio.trim();
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(precio)) {
    return 'Introduce un precio válido en MXN, con máximo dos decimales.';
  }
  return { descripcion, duracion_minutos, precio };
};

export default function Servicios() {
  const { usuario, logout } = useAuth();
  const esAdmin = usuario?.rol === 'ADMIN';
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [formulario, setFormulario] = useState<FormularioServicio>({ ...formularioVacio });
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarServicios = async () => {
    const lista = esAdmin ? await obtenerServiciosAdmin() : await obtenerServicios();
    setServicios(lista);
  };

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    (esAdmin ? obtenerServiciosAdmin() : obtenerServicios())
      .then((lista) => { if (vigente) { setServicios(lista); setError(''); } })
      .catch((err: unknown) => { if (vigente) setError(mensajeError(err, 'No se pudieron consultar los servicios.')); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [esAdmin]);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-MX');
    return servicios.filter((servicio) => servicio.descripcion.toLocaleLowerCase('es-MX').includes(texto));
  }, [servicios, busqueda]);

  const iniciarEdicion = (servicio: Servicio) => {
    setEditandoId(servicio.id_servicio);
    setFormulario({
      descripcion: servicio.descripcion,
      horas: String(Math.floor(servicio.duracion_minutos / 60)),
      minutos: String(servicio.duracion_minutos % 60),
      precio: String(servicio.precio),
    });
    setError('');
    setMensaje('');
    document.getElementById('sv-formulario')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setFormulario({ ...formularioVacio });
  };

  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = validarFormulario(formulario);
    if (typeof datos === 'string') { setError(datos); setMensaje(''); return; }

    setProcesando(true);
    setError('');
    setMensaje('');
    try {
      if (editandoId === null) {
        await crearServicio(datos);
        setMensaje('Servicio registrado correctamente.');
      } else {
        await editarServicio(editandoId, datos);
        setMensaje('Servicio actualizado correctamente.');
      }
      limpiarFormulario();
      await cargarServicios();
    } catch (err: unknown) {
      setError(mensajeError(err, 'No se pudo guardar el servicio.'));
    } finally {
      setProcesando(false);
    }
  };

  const cambiarEstado = async (servicio: Servicio) => {
    const activo = servicio.activo === 1 ? 0 : 1;
    if (!window.confirm(`¿${activo ? 'Activar' : 'Desactivar'} el servicio “${servicio.descripcion}”?`)) return;
    setProcesando(true);
    setError('');
    setMensaje('');
    try {
      await cambiarEstadoServicio(servicio.id_servicio, activo);
      await cargarServicios();
      setMensaje(activo ? 'Servicio activado.' : 'Servicio desactivado; ya no aparecerá en el catálogo público.');
    } catch (err: unknown) {
      setError(mensajeError(err, 'No se pudo actualizar el estado.'));
    } finally {
      setProcesando(false);
    }
  };

  if (!usuario) return null;

  return (
    <main className="sv-pagina">
      <header className="sv-header">
        <Link to="/dashboard" className="sv-marca">
          <img src={logo} alt="Logo de Dary Nails" />
          <span><strong>Dary Nails</strong><small>ESTUDIO DE UÑAS</small></span>
        </Link>
        <nav className="sv-header-acciones" aria-label="Navegación de servicios">
          <ThemeToggle />
          <span className="sv-saludo">{usuario.nombre} · {usuario.rol}</span>
          <Link className="sv-boton-volver" to="/dashboard">← Inicio</Link>
          <button className="sv-boton-volver" type="button" onClick={logout}>Salir</button>
        </nav>
      </header>

      <div className="sv-contenedor">
        <div className="sv-presentacion">
          <div>
            <p className="sv-kicker">DARY NAILS · NUESTROS SERVICIOS</p>
            <h1>Un detalle de belleza <em>para ti.</em></h1>
            <p>Conoce nuestros tratamientos, su duración y su precio antes de agendar tu cita.</p>
          </div>
          <span className="sv-contador">{servicios.filter((s) => s.activo === 1).length} servicios disponibles</span>
        </div>

        {error && <div className="sv-alerta sv-error" role="alert">{error}</div>}
        {mensaje && <div className="sv-alerta sv-exito" role="status">{mensaje}</div>}

        <div className={esAdmin ? 'sv-grid sv-admin' : 'sv-grid'}>
          {esAdmin && (
            <form className="sv-tarjeta sv-formulario" id="sv-formulario" onSubmit={(evento) => { void guardar(evento); }}>
              <span className="sv-kicker">SOLO ADMINISTRACIÓN</span>
              <h2>{editandoId === null ? 'Nuevo servicio' : 'Editar servicio'}</h2>
              <label htmlFor="sv-descripcion">Nombre o descripción del servicio</label>
              <textarea id="sv-descripcion" rows={3} maxLength={500} value={formulario.descripcion}
                onChange={(evento) => setFormulario((f) => ({ ...f, descripcion: evento.target.value }))}
                placeholder="Ej. Manicura semipermanente" required />
              <div className="sv-form-fila">
                <div>
                  <label htmlFor="sv-horas">Horas</label>
                  <input id="sv-horas" type="number" min="0" max="8" step="1" value={formulario.horas}
                    onChange={(evento) => setFormulario((f) => ({ ...f, horas: evento.target.value }))} required />
                </div>
                <div>
                  <label htmlFor="sv-minutos">Minutos</label>
                  <input id="sv-minutos" type="number" min="0" max="59" step="1" value={formulario.minutos}
                    onChange={(evento) => setFormulario((f) => ({ ...f, minutos: evento.target.value }))} required />
                </div>
              </div>
              <p className="sv-ayuda">El sistema guardará la duración en minutos. Se mostrará como horas y minutos.</p>
              <label htmlFor="sv-precio">Precio (MXN)</label>
              <input id="sv-precio" type="number" min="0" max="9999999999.99" step="0.01" placeholder="Ej. 250.00"
                value={formulario.precio} onChange={(evento) => setFormulario((f) => ({ ...f, precio: evento.target.value }))} required />
              <div className="sv-form-acciones">
                <button type="submit" className="sv-boton-principal" disabled={procesando}>
                  {procesando ? 'Guardando...' : editandoId === null ? 'Registrar servicio' : 'Guardar cambios'}
                </button>
                {editandoId !== null && (
                  <button type="button" className="sv-boton-secundario" onClick={limpiarFormulario} disabled={procesando}>Cancelar</button>
                )}
              </div>
            </form>
          )}

          <section className="sv-tarjeta sv-catalogo" aria-label="Catálogo de servicios">
            <div className="sv-catalogo-header">
              <div>
                <span className="sv-kicker">ELIGE TU FAVORITO</span>
                <h2>{esAdmin ? 'Servicios registrados' : 'Nuestros servicios'}</h2>
              </div>
              <label className="sv-busqueda">
                <span>Buscar servicio</span>
                <input type="search" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)}
                  placeholder="Ej. Gelish, manicura, pedicura..." />
              </label>
            </div>
            {cargando ? <p className="sv-vacio">Cargando servicios...</p> : filtrados.length === 0 ? (
              <div className="sv-vacio">{servicios.length === 0 ? 'Aún no hay servicios registrados.' : 'No encontramos servicios con ese nombre.'}</div>
            ) : (
              <div className="sv-lista">
                {filtrados.map((servicio) => (
                  <article className={servicio.activo ? 'sv-servicio' : 'sv-servicio sv-inactivo'} key={servicio.id_servicio}>
                    <div className="sv-servicio-contenido">
                      <div className="sv-servicio-titulo">
                        <h3>{servicio.descripcion}</h3>
                        {esAdmin && <span className={servicio.activo ? 'sv-estado' : 'sv-estado sv-estado-apagado'}>
                          {servicio.activo ? 'Activo' : 'Inactivo'}
                        </span>}
                      </div>
                      <div className="sv-detalles">
                        <span>◷ {servicio.duracion_formato}</span>
                        <strong>{formatoPrecio(servicio.precio)}</strong>
                      </div>
                    </div>
                    {esAdmin && (
                      <div className="sv-acciones">
                        <button type="button" className="sv-boton-secundario" onClick={() => iniciarEdicion(servicio)} disabled={procesando}>Editar</button>
                        <button type="button" className="sv-boton-secundario" onClick={() => { void cambiarEstado(servicio); }} disabled={procesando}>
                          {servicio.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
            {!esAdmin && <p className="sv-nota">Próximamente podrás reservar directamente desde nuestra agenda de citas.</p>}
          </section>
        </div>
        <footer className="sv-footer">DARY NAILS · ESTUDIO DE UÑAS · HECHO CON CARIÑO ♡</footer>
      </div>
    </main>
  );
}
