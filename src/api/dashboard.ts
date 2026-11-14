import api from './api';
import type { RespuestaDashboard } from '../types/dashboard';

export const obtenerResumenDashboard = async (): Promise<RespuestaDashboard> => {
  const { data } = await api.get<RespuestaDashboard>('/dashboard/resumen');
  return data;
};
