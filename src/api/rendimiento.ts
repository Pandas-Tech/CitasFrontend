import api from './api';
import type { EmpleadaRendimiento, CargaDia, CitaRendimiento } from '../types/rendimiento';

const BASE = '/rendimiento';

export const obtenerEmpleadasRendimiento = async (): Promise<EmpleadaRendimiento[]> => {
  const { data } = await api.get<{ empleadas: EmpleadaRendimiento[] }>(`${BASE}/empleadas`);
  return data.empleadas;
};

export const obtenerCargaRendimiento = async (
  desde: string, hasta: string, idEmpleado: number | null,
): Promise<CargaDia[]> => {
  const { data } = await api.get<{ dias: CargaDia[] }>(`${BASE}/resumen`, {
    params: { desde, hasta, ...(idEmpleado ? { id_empleado: idEmpleado } : {}) },
  });
  return data.dias;
};

export const obtenerCitasRendimiento = async (
  fecha: string, idEmpleado: number | null,
): Promise<CitaRendimiento[]> => {
  const { data } = await api.get<{ citas: CitaRendimiento[] }>(`${BASE}/citas`, {
    params: { fecha, ...(idEmpleado ? { id_empleado: idEmpleado } : {}) },
  });
  return data.citas;
};

export const registrarAccionRendimiento = async (
  idCita: number, tipo: 'llegada' | 'iniciar' | 'finalizar',
): Promise<void> => {
  await api.post(`${BASE}/citas/${idCita}/${tipo}`);
};
