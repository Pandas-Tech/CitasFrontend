import api from './api';
import type { DatosFicha, DatosUsuario, FichaGestion, NuevoUsuario, UsuarioGestion } from '../types/gestion';

// El interceptor JWT ya existe en src/api/api.ts.
export const obtenerUsuarios = async (): Promise<UsuarioGestion[]> => {
  const { data } = await api.get<{ usuarios: UsuarioGestion[] }>('/usuarios');
  return data.usuarios;
};
export const crearUsuario = async (usuario: NuevoUsuario) => {
  const { data } = await api.post<{ usuario: UsuarioGestion }>('/usuarios', usuario);
  return data.usuario;
};
export const editarUsuario = async (id: number, usuario: DatosUsuario) => {
  const { data } = await api.put<{ usuario: UsuarioGestion }>(`/usuarios/${id}`, usuario);
  return data.usuario;
};
export const cambiarEstadoUsuario = async (id: number, activo: number) => {
  const { data } = await api.patch(`/usuarios/${id}/estado`, { activo });
  return data;
};

export const obtenerClientes = async (): Promise<FichaGestion[]> => {
  const { data } = await api.get<{ clientes: FichaGestion[] }>('/clientes');
  return data.clientes;
};
export const obtenerEmpleados = async (): Promise<FichaGestion[]> => {
  const { data } = await api.get<{ empleados: FichaGestion[] }>('/empleados');
  return data.empleados;
};
export const crearCliente = async (ficha: DatosFicha) => {
  const { data } = await api.post('/clientes', ficha);
  return data;
};
export const editarCliente = async (id: number, ficha: DatosFicha) => {
  const { data } = await api.put(`/clientes/${id}`, ficha);
  return data;
};
export const cambiarEstadoCliente = async (id: number, activo: number) => {
  const { data } = await api.patch(`/clientes/${id}/estado`, { activo });
  return data;
};
export const crearEmpleado = async (ficha: DatosFicha) => {
  const { data } = await api.post('/empleados', ficha);
  return data;
};
export const editarEmpleado = async (id: number, ficha: DatosFicha) => {
  const { data } = await api.put(`/empleados/${id}`, ficha);
  return data;
};
export const cambiarEstadoEmpleado = async (id: number, activo: number) => {
  const { data } = await api.patch(`/empleados/${id}/estado`, { activo });
  return data;
};
