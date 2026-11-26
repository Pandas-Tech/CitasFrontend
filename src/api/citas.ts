import api from './api';
import type {
  Cita, ServicioCita, EmpleadaCita, ClienteCita, HorarioCita, DatosNuevaCita,
} from '../types/citas';

export const obtenerCatalogoCitas = async (): Promise<ServicioCita[]> => {
  const { data } = await api.get<{ servicios: ServicioCita[] }>('/citas/catalogo');
  return data.servicios;
};

export const obtenerEmpleadasCita = async (id_servicio: number): Promise<EmpleadaCita[]> => {
  const { data } = await api.get<{ empleados: EmpleadaCita[] }>('/citas/empleados', {
    params: { id_servicio },
  });
  return data.empleados;
};

export const obtenerClientesCita = async (buscar = ''): Promise<ClienteCita[]> => {
  const { data } = await api.get<{ clientes: ClienteCita[] }>('/citas/clientes', {
    params: { buscar },
  });
  return data.clientes;
};

export const obtenerHorariosCita = async (
  id_empleado: number, id_servicio: number, fecha: string,
): Promise<HorarioCita[]> => {
  const { data } = await api.get<{ horarios: HorarioCita[] }>('/citas/disponibilidad', {
    params: { id_empleado, id_servicio, fecha },
  });
  return data.horarios;
};

export const obtenerMisCitas = async (desde: string, hasta: string): Promise<Cita[]> => {
  const { data } = await api.get<{ citas: Cita[] }>('/citas', {
    params: { desde, hasta },
  });
  return data.citas;
};

export const crearCita = async (datos: DatosNuevaCita): Promise<Cita> => {
  const { data } = await api.post<{ cita: Cita }>('/citas', datos);
  return data.cita;
};

export const cancelarCita = async (id: number, motivo: string): Promise<void> => {
  await api.patch(`/citas/${id}/cancelar`, { motivo });
};

export const reprogramarCita = async (id: number, inicio: string, id_empleado: number): Promise<void> => {
  await api.patch(`/citas/${id}/reprogramar`, { inicio, id_empleado });
};

export const confirmarCita = async (id: number): Promise<void> => {
  await api.patch(`/citas/${id}/confirmar`);
};
