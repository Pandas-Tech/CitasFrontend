export interface ServicioCita {
  id_servicio: number;
  descripcion: string;
  duracion_minutos: number;
  duracion_formato: string;
  precio: string | number;
}

export interface EmpleadaCita {
  id_empleado: number;
  nombre: string;
  apellido: string | null;
}

export interface ClienteCita {
  id_cliente: number;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
}

export interface HorarioCita {
  inicio: string; // ISO 8601 UTC devuelto por la API
  fin: string;
}

export type EstadoCita = 'PENDIENTE' | 'CONFIRMADA' | 'EN_PROCESO' |
  'COMPLETADA' | 'CANCELADA' | 'NO_ASISTIO';

export interface Cita {
  id_cita: number;
  id_cliente: number;
  cliente: string;
  id_empleado: number;
  empleado: string;
  id_servicio: number;
  servicio: string;
  inicio: string;
  fin: string;
  duracion_formato: string;
  precio_aplicado: string | number;
  estado: EstadoCita;
  ocupa_agenda: boolean;
  observaciones: string | null;
  motivo_cancelacion: string | null;
}

export interface DatosNuevaCita {
  id_cliente?: number;
  id_servicio: number;
  id_empleado: number;
  inicio: string;
  observaciones?: string | null;
}
