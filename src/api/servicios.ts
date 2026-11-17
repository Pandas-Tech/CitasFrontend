import api from './api';
import type { DatosServicio, Servicio } from '../types/servicio';

export const obtenerServicios = async (): Promise<Servicio[]> => {
  const { data } = await api.get<{ servicios: Servicio[] }>('/servicios');
  return data.servicios;
};

export const obtenerServiciosAdmin = async (): Promise<Servicio[]> => {
  const { data } = await api.get<{ servicios: Servicio[] }>('/servicios/admin');
  return data.servicios;
};

export const crearServicio = async (servicio: DatosServicio): Promise<Servicio> => {
  const { data } = await api.post<{ servicio: Servicio }>('/servicios', servicio);
  return data.servicio;
};

export const editarServicio = async (id: number, servicio: DatosServicio): Promise<Servicio> => {
  const { data } = await api.put<{ servicio: Servicio }>(`/servicios/${id}`, servicio);
  return data.servicio;
};

export const cambiarEstadoServicio = async (id: number, activo: number): Promise<Servicio> => {
  const { data } = await api.patch<{ servicio: Servicio }>(`/servicios/${id}/estado`, { activo });
  return data.servicio;
};
