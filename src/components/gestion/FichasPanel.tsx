import { useEffect, useMemo, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  obtenerClientes, obtenerEmpleados, crearCliente, crearEmpleado,
  editarCliente, editarEmpleado, cambiarEstadoCliente, cambiarEstadoEmpleado,
} from '../../api/gestion';
import type { DatosFicha, FichaGestion } from '../../types/gestion';

type Tipo = 'clientes' | 'empleados';
const vacio: DatosFicha = { nombre: '', apellido: '', telefono: '' };
const errorApi = (error: unknown, alterno: string) =>
  axios.isAxiosError(error) && typeof error.response?.data?.mensaje === 'string' ? error.response.data.mensaje : alterno;

export default function FichasPanel({ tipo }: { tipo: Tipo }) {
  const esCliente = tipo === 'clientes';
  const etiqueta = esCliente ? 'Clientas' : 'Empleados';
  const singular = esCliente ? 'clienta' : 'empleado';
  const [lista, setLista] = useState<FichaGestion[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<DatosFicha>({ ...vacio });
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = async () => {
    setCargando(true);
    try {
      setLista(esCliente ? await obtenerClientes() : await obtenerEmpleados());
      setError('');
    } catch (err) { setError(errorApi(err, `No se pudo cargar el catálogo de ${etiqueta.toLowerCase()}.`)); }
    finally { setCargando(false); }
  };
  useEffect(() => { void cargar(); }, [tipo]);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-MX');
    return lista.filter(f => [f.nombre, f.apellido ?? '', f.telefono ?? '', f.correo ?? ''].join(' ').toLocaleLowerCase('es-MX').includes(texto));
  }, [lista, busqueda]);
  const obtenerId = (f: FichaGestion) => esCliente ? f.id_cliente! : f.id_empleado!;

  const editar = (f: FichaGestion) => {
    setEditando(obtenerId(f));
    setForm({ nombre: f.nombre, apellido: f.apellido ?? '', telefono: f.telefono ?? '' });
    setError(''); setExito('');
    document.getElementById('gp-form-ficha')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const limpiar = () => { setEditando(null); setForm({ ...vacio }); };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setProcesando(true); setError(''); setExito('');
    try {
      if (editando === null) {
        if (esCliente) await crearCliente(form); else await crearEmpleado(form);
        setExito(`Ficha de ${singular} registrada. Puedes crearle una cuenta desde Usuarios.`);
      } else {
        if (esCliente) await editarCliente(editando, form); else await editarEmpleado(editando, form);
        setExito('Datos actualizados correctamente.');
      }
      limpiar(); await cargar();
    } catch (err) { setError(errorApi(err, 'No se pudieron guardar los datos.')); }
    finally { setProcesando(false); }
  };

  const alternarEstado = async (f: FichaGestion) => {
    const id = obtenerId(f);
    const nuevoEstado = f.activo === 1 ? 0 : 1;
    if (!window.confirm(`¿${nuevoEstado === 1 ? 'Activar' : 'Desactivar'} a ${f.nombre}?`)) return;
    setProcesando(true); setError(''); setExito('');
    try {
      if (esCliente) await cambiarEstadoCliente(id, nuevoEstado);
      else await cambiarEstadoEmpleado(id, nuevoEstado);
      setExito('Estado actualizado.'); await cargar();
    } catch (err) { setError(errorApi(err, 'No se pudo modificar el estado.')); }
    finally { setProcesando(false); }
  };

  return (
    <section className="gp-panel" role="tabpanel" aria-label={etiqueta}>
      <div className="gp-resumen">
        <div><span>REGISTRADOS</span><strong>{lista.length}</strong></div>
        <div><span>ACTIVOS</span><strong>{lista.filter(f => f.activo === 1).length}</strong></div>
        <div><span>CON ACCESO</span><strong>{lista.filter(f => f.id_usuario !== null).length}</strong></div>
      </div>
      <div className="gp-columnas">
        <form id="gp-form-ficha" className="gp-tarjeta gp-form" onSubmit={(e) => void guardar(e)}>
          <div className="gp-bloque-titulo"><span className="gp-etiqueta">{esCliente ? 'DIRECTORIO DE CLIENTAS' : 'EQUIPO DE TRABAJO'}</span><h2>{editando === null ? `Nueva ficha de ${singular}` : `Editar ficha #${editando}`}</h2></div>
          <p className="gp-ayuda">Puedes registrar {esCliente ? 'una clienta para agendarla en recepción' : 'un empleado para asignarle servicios y horarios'} sin necesidad de crear una cuenta de acceso.</p>
          <div className="gp-dos">
            <label>Nombre<input required minLength={2} maxLength={100} value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></label>
            <label>Apellido<input maxLength={100} value={form.apellido} onChange={e => setForm({ ...form, apellido: e.target.value })} /></label>
          </div>
          <label>Teléfono<input type="tel" maxLength={25} placeholder="Ej. 962 123 4567" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} /></label>
          <p className="gp-ayuda">Para darle acceso después, ve a <strong>Usuarios</strong>, elige el rol correspondiente y selecciona su ficha en el desplegable.</p>
          <div className="gp-acciones"><button type="submit" disabled={procesando} className="gp-boton">{procesando ? 'Guardando…' : editando === null ? `Registrar ${singular}` : 'Guardar cambios'}</button>
            {editando !== null && <button type="button" className="gp-secundario" onClick={limpiar}>Cancelar</button>}
          </div>
        </form>
        <div className="gp-tarjeta gp-tabla-contenedor">
          <div className="gp-lista-titulo"><div><span className="gp-etiqueta">CATÁLOGO</span><h2>{etiqueta} registrados</h2></div><button type="button" className="gp-secundario" onClick={() => void cargar()}>Actualizar</button></div>
          <label className="gp-buscar"><span>Buscar</span><input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Nombre, teléfono o correo" /></label>
          {error && <p role="alert" className="gp-error">{error}</p>}
          {exito && <p role="status" className="gp-exito">{exito}</p>}
          {cargando ? <p className="gp-ayuda">Cargando registros…</p> : filtrados.length === 0 ? <p className="gp-ayuda">Todavía no hay registros para mostrar.</p> : (
            <div className="gp-scroll"><table className="gp-tabla"><thead><tr><th>Nombre</th><th>Contacto</th><th>Acceso</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
              {filtrados.map(f => <tr key={obtenerId(f)}>
                <td><strong>{f.nombre} {f.apellido ?? ''}</strong><small>Ficha #{obtenerId(f)}</small></td>
                <td>{f.telefono || '—'}<small>{f.correo || 'Sin correo asociado'}</small></td>
                <td>{f.id_usuario ? 'Con cuenta' : 'Sin cuenta'}</td>
                <td><span className={f.activo === 1 ? 'gp-estado si' : 'gp-estado no'}>{f.activo === 1 ? 'Activo' : 'Inactivo'}</span></td>
                <td><div className="gp-fila-acciones"><button type="button" disabled={procesando} onClick={() => editar(f)}>Editar</button>
                  <button type="button" disabled={procesando} onClick={() => void alternarEstado(f)}>{f.activo === 1 ? 'Desactivar' : 'Activar'}</button></div></td>
              </tr>)}
            </tbody></table></div>
          )}
          <p className="gp-ayuda">Las bajas son lógicas; no se elimina el historial. No se permite desactivar una ficha con citas futuras activas.</p>
        </div>
      </div>
    </section>
  );
}
