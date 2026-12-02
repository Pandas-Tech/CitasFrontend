export interface TicketCitaDetalle {
  id_cita: number;
  id_cliente?: number;
  id_empleado?: number;
  id_servicio?: number;
  servicio: string;
  cliente: string;
  empleado: string;
  inicio: string;
  fin: string;
  estado: string;
  duracion_formato?: string;
  precio_aplicado?: string | number;
}

export interface TicketCita {
  id_ticket: number;
  token_qr: string;
  activo: number;
  emitido_en: string;
  regenerado_en: string | null;
  usado_en: string | null;
  usado_por: number | null;
  estado_ticket: 'ACTIVO' | 'USADO';
  cita: TicketCitaDetalle;
}

export interface ResultadoEscaneo {
  id_cita: number;
  servicio: string;
  cliente: string;
  empleado: string;
  inicio: string;
  fin: string;
  estado: string;
  llegada_en: string | null;
  inicio_real: string | null;
  ya_iniciada: boolean;
}
