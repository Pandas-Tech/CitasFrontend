import api from './api';
import type {
  BloqueoAgenda, CatalogosAgenda, DatosBloqueo, DatosHorario, DatosRangoHorario, ResultadoRangoHorario,
  HorarioDisponible, HorarioLaboral, JornadaEmpleado,
} from '../types/configuracionAgenda';

const BASE = '/configuracion-agenda';

export const obtenerCatalogosAgenda = async (): Promise<CatalogosAgenda> => {
  const { data } = await api.get<CatalogosAgenda>(`${BASE}/catalogos`);
  return data;
};

export const obtenerAsignaciones = async (idEmpleado: number): Promise<number[]> => {
  const { data } = await api.get<{ id_servicios: number[] }>(`${BASE}/empleados/${idEmpleado}/servicios`);
  return data.id_servicios;
};

export const guardarAsignaciones = async (idEmpleado: number, ids: number[]): Promise<number[]> => {
  const { data } = await api.put<{ id_servicios: number[] }>(`${BASE}/empleados/${idEmpleado}/servicios`, {
    id_servicios: ids,
  });
  return data.id_servicios;
};

export const obtenerHorarios = async (idEmpleado: number): Promise<HorarioLaboral[]> => {
  const { data } = await api.get<{ horarios: HorarioLaboral[] }>(`${BASE}/empleados/${idEmpleado}/horarios`);
  return data.horarios;
};

export const crearHorario = async (idEmpleado: number, horario: Omit<DatosHorario, 'activo'>) => {
  await api.post(`${BASE}/empleados/${idEmpleado}/horarios`, horario);
};

export const crearHorariosRango = async (idEmpleado: number, datos: DatosRangoHorario): Promise<ResultadoRangoHorario> => {
  const { data } = await api.post<ResultadoRangoHorario>(
    `${BASE}/empleados/${idEmpleado}/horarios/rango`, datos
  );
  return data;
};

export const editarHorario = async (idHorario: number, horario: DatosHorario) => {
  await api.put(`${BASE}/horarios/${idHorario}`, horario);
};

export const cambiarEstadoHorario = async (idHorario: number, activo: number) => {
  await api.patch(`${BASE}/horarios/${idHorario}/estado`, { activo });
};

export const obtenerBloqueos = async (idEmpleado: number): Promise<BloqueoAgenda[]> => {
  const { data } = await api.get<{ bloqueos: BloqueoAgenda[] }>(`${BASE}/empleados/${idEmpleado}/bloqueos`);
  return data.bloqueos;
};

export const crearBloqueo = async (idEmpleado: number, bloqueo: DatosBloqueo) => {
  await api.post(`${BASE}/empleados/${idEmpleado}/bloqueos`, bloqueo);
};

export const eliminarBloqueo = async (idBloqueo: number) => {
  await api.delete(`${BASE}/bloqueos/${idBloqueo}`);
};

export const obtenerDisponibilidad = async (idEmpleado: number, idServicio: number, fecha: string) => {
  const { data } = await api.get<{ horarios: HorarioDisponible[] }>(`${BASE}/disponibilidad`, {
    params: { id_empleado: idEmpleado, id_servicio: idServicio, fecha },
  });
  return data.horarios;
};


export const obtenerJornadaEmpleado = async (idEmpleado: number, fecha: string): Promise<JornadaEmpleado> => {
  const { data } = await api.get<JornadaEmpleado>(`${BASE}/empleados/${idEmpleado}/jornada`, {
    params: { fecha },
  });
  return data;
};
