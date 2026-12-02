import api from './api';
import type { TicketCita, ResultadoEscaneo } from '../types/tickets';

export const obtenerTicketCita = async (id_cita: number): Promise<TicketCita> => {
  const { data } = await api.get<{ ticket: TicketCita }>(`/tickets/cita/${id_cita}`);
  return data.ticket;
};

export const regenerarTicketCita = async (id_cita: number): Promise<TicketCita> => {
  const { data } = await api.post<{ ticket: TicketCita }>(`/tickets/cita/${id_cita}/regenerar`);
  return data.ticket;
};

export const escanearTicket = async (token_qr: string): Promise<{ mensaje: string; cita: ResultadoEscaneo }> => {
  const { data } = await api.post<{ mensaje: string; cita: ResultadoEscaneo }>('/tickets/escanear', { token_qr });
  return data;
};
