import { useEffect, useMemo, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  obtenerUsuarios, obtenerClientes, obtenerEmpleados,
  crearUsuario, editarUsuario, cambiarEstadoUsuario,
} from '../../api/gestion';
import type { FichaGestion, RolGestion, UsuarioGestion } from '../../types/gestion';
import { useAuth } from '../../context/AuthContext';

interface FormUsuario {
  nombre: string;
  apellido: string;
  correo: string;
  password: string;
  confirmar: string;
  rol: RolGestion;
  id_ficha: string;
}
const vacio: FormUsuario = { nombre: '', apellido: '', correo: '', password: '', confirmar: '', rol: 'CLIENTE', id_ficha: '' };
const mensajeError = (err: unknown, defecto: string) =>
  axios.isAxiosError(err) && typeof err.response?.data?.mensaje === 'string' ? err.response.data.mensaje : defecto;

export default function UsuariosPanel() {
  const { usuario: sesion } = useAuth();
  const [usuarios, setUsuarios] = useState<UsuarioGestion[]>([]);
  const [clientas, setClientas] = useState<FichaGestion[]>([]);
  const [empleados, setEmpleados] = useState<FichaGestion[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<FormUsuario>({ ...vacio });
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = async () => {
    setCargando(true);
    try {
      const [u, c, e] = await Promise.all([obtenerUsuarios(), obtenerClientes(), obtenerEmpleados()]);
      setUsuarios(u); setClientas(c); setEmpleados(e); setError('');
    } catch (err) { setError(mensajeError(err, 'No se pudo consultar la gestión de usuarios.')); }
    finally { setCargando(false); }
  };
  useEffect(() => { void cargar(); }, []);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-MX');
    return usuarios.filter(u => [u.nombre, u.apellido ?? '', u.correo, u.rol].join(' ').toLocaleLowerCase('es-MX').includes(texto));
  }, [usuarios, busqueda]);

  const fichasSinAcceso = (form.rol === 'CLIENTE' ? clientas : form.rol === 'EMPLEADO' ? empleados : [])
    .filter(f => f.activo === 1 && !f.id_usuario);

  const iniciarEdicion = (u: UsuarioGestion) => {
    setEditando(u.id_usuario);
    setForm({ nombre: u.nombre, apellido: u.apellido ?? '', correo: u.correo,
      password: '', confirmar: '', rol: u.rol, id_ficha: '' });
    setError(''); setExito('');
    document.getElementById('gp-form-usuario')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const limpiar = () => { setEditando(null); setForm({ ...vacio }); };

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(''); setExito('');
    if (form.password !== form.confirmar) { setError('Las contraseñas no coinciden.'); return; }
    if (editando === null && form.password.length < 12) { setError('La contraseña requiere al menos 12 caracteres.'); return; }
    if (form.password && form.password.length < 12) { setError('La nueva contraseña requiere al menos 12 caracteres.'); return; }
    setProcesando(true);
    try {
      if (editando !== null) {
        await editarUsuario(editando, { nombre: form.nombre, apellido: form.apellido, correo: form.correo, password: form.password });
        setExito('Cuenta actualizada. El rol permanece sin cambios.');
      } else {
        const asociar = form.id_ficha ? Number(form.id_ficha) : null;
        await crearUsuario({ nombre: form.nombre, apellido: form.apellido, correo: form.correo,
          password: form.password, rol: form.rol,
          ...(asociar && form.rol === 'CLIENTE' ? { id_cliente: asociar } : {}),
          ...(asociar && form.rol === 'EMPLEADO' ? { id_empleado: asociar } : {}),
        });
        setExito('Cuenta creada y ficha asociada correctamente.');
      }
      limpiar();
      await cargar();
    } catch (err) { setError(mensajeError(err, 'No se pudo guardar el usuario.')); }
    finally { setProcesando(false); }
  };
  const alternarEstado = async (u: UsuarioGestion) => {
    if (u.id_usuario === sesion?.id_usuario && u.activo === 1) {
      setError('No puedes desactivar tu propia cuenta.'); return;
    }
    if (!window.confirm(`${u.activo === 1 ? '¿Desactivar' : '¿Activar'} el acceso de ${u.nombre}?`)) return;
    setProcesando(true); setError(''); setExito('');
    try {
      await cambiarEstadoUsuario(u.id_usuario, u.activo === 1 ? 0 : 1);
      setExito('Estado de acceso actualizado.'); await cargar();
    } catch (err) { setError(mensajeError(err, 'No se pudo cambiar el estado.')); }
    finally { setProcesando(false); }
  };

  return (
    <section className="gp-panel" role="tabpanel" aria-label="Usuarios">
      <div className="gp-resumen">
        <div><span>CUENTAS</span><strong>{usuarios.length}</strong></div>
        <div><span>ACTIVAS</span><strong>{usuarios.filter(u => u.activo === 1).length}</strong></div>
        <div><span>ADMINISTRADORES</span><strong>{usuarios.filter(u => u.rol === 'ADMIN').length}</strong></div>
      </div>
      <div className="gp-columnas">
        <form id="gp-form-usuario" className="gp-tarjeta gp-form" onSubmit={(e) => void guardar(e)}>
          <div className="gp-bloque-titulo"><span className="gp-etiqueta">ACCESOS</span><h2>{editando === null ? 'Crear usuario' : `Editar usuario #${editando}`}</h2></div>
          <p className="gp-ayuda">Las cuentas CLIENTE y EMPLEADO generan una ficha nueva, o puedes vincular una ficha existente sin acceso.</p>
          <div className="gp-dos">
            <label>Nombre<input required minLength={2} maxLength={100} value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} /></label>
            <label>Apellido<input maxLength={100} value={form.apellido} onChange={e => setForm({ ...form, apellido: e.target.value })} /></label>
          </div>
          <label>Correo electrónico<input required type="email" maxLength={255} autoComplete="off" value={form.correo} onChange={e => setForm({ ...form, correo: e.target.value })} /></label>
          <label>Rol
            <select disabled={editando !== null} value={form.rol} onChange={e => setForm({ ...form, rol: e.target.value as RolGestion, id_ficha: '' })}>
              <option value="CLIENTE">CLIENTE</option><option value="EMPLEADO">EMPLEADO</option><option value="ADMIN">ADMIN</option>
            </select>
          </label>
          {editando === null && form.rol !== 'ADMIN' && <label>Ficha previa (opcional)
            <select value={form.id_ficha} onChange={e => {
              const ficha = fichasSinAcceso.find(f => (form.rol === 'CLIENTE' ? f.id_cliente : f.id_empleado) === Number(e.target.value));
              setForm({ ...form, id_ficha: e.target.value,
                nombre: ficha?.nombre ?? form.nombre, apellido: ficha?.apellido ?? form.apellido });
            }}>
              <option value="">Crear ficha nueva automáticamente</option>
              {fichasSinAcceso.map(f => {
                const id = form.rol === 'CLIENTE' ? f.id_cliente : f.id_empleado;
                return <option value={id} key={id}>{f.nombre} {f.apellido ?? ''} · ficha #{id}</option>;
              })}
            </select>
          </label>}
          <div className="gp-dos">
            <label>{editando === null ? 'Contraseña' : 'Nueva contraseña (opcional)'}
              <input type="password" autoComplete="new-password" required={editando === null} minLength={12} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editando === null ? 'Mínimo 12 caracteres' : 'Dejar vacía para conservar'} />
            </label>
            <label>Confirmar contraseña
              <input type="password" autoComplete="new-password" required={editando === null || !!form.password} value={form.confirmar} onChange={e => setForm({ ...form, confirmar: e.target.value })} />
            </label>
          </div>
          <p className="gp-ayuda">Por seguridad, el rol no cambia después de crear la cuenta. La contraseña se almacena cifrada, nunca en texto plano.</p>
          <div className="gp-acciones">
            <button type="submit" disabled={procesando} className="gp-boton">{procesando ? 'Guardando…' : editando === null ? 'Crear cuenta' : 'Guardar cambios'}</button>
            {editando !== null && <button type="button" className="gp-secundario" onClick={limpiar}>Cancelar</button>}
          </div>
        </form>
        <div className="gp-tarjeta gp-tabla-contenedor">
          <div className="gp-lista-titulo"><div><span className="gp-etiqueta">DIRECTORIO</span><h2>Usuarios registrados</h2></div><button type="button" className="gp-secundario" onClick={() => void cargar()}>Actualizar</button></div>
          <label className="gp-buscar"><span>Buscar usuario</span><input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Nombre, correo o rol" /></label>
          {error && <p role="alert" className="gp-error">{error}</p>}
          {exito && <p role="status" className="gp-exito">{exito}</p>}
          {cargando ? <p className="gp-ayuda">Consultando cuentas…</p> : filtrados.length === 0 ? <p className="gp-ayuda">No se encontraron usuarios.</p> : (
            <div className="gp-scroll"><table className="gp-tabla"><thead><tr><th>Usuario</th><th>Rol</th><th>Acceso</th><th>Acciones</th></tr></thead><tbody>
              {filtrados.map(u => <tr key={u.id_usuario}>
                <td><strong>{u.nombre} {u.apellido ?? ''}</strong><small>{u.correo}</small></td>
                <td>{u.rol}</td><td><span className={u.activo === 1 ? 'gp-estado si' : 'gp-estado no'}>{u.activo === 1 ? 'Activo' : 'Inactivo'}</span></td>
                <td><div className="gp-fila-acciones"><button disabled={procesando} type="button" onClick={() => iniciarEdicion(u)}>Editar</button><button disabled={procesando || u.id_usuario === sesion?.id_usuario} type="button" onClick={() => void alternarEstado(u)}>{u.activo === 1 ? 'Desactivar' : 'Activar'}</button></div></td>
              </tr>)}
            </tbody></table></div>
          )}
          <p className="gp-ayuda">Se muestran hasta 300 registros recientes. Las cuentas inactivas conservan su historial.</p>
        </div>
      </div>
    </section>
  );
}
