export interface EmpleadaRendimiento {
  id_empleado: number;
  nombre: string;
}

export interface CargaDia {
  fecha: string;
  id_empleado: number;
  empleado: string;
  minutos_jornada: number;
  minutos_reservados: number;
  minutos_bloqueados: number;
  minutos_libres: number;
  ocupacion_pct: number | null;
  citas_programadas: number | string;
  citas_pendientes: number | string;
  citas_en_proceso: number | string;
  citas_completadas: number | string;
  clientas_en_espera: number | string;
  citas_con_medicion: number | string;
  minutos_reales_promedio: number | null;
  desviacion_promedio_minutos: number | null;
}

export interface CitaRendimiento {
  id_cita: number;
  id_empleado: number;
  empleado: string;
  clienta: string;
  servicio: string;
  estado: string;
  inicio: string;
  fin: string;
  llegada_en: string | null;
  inicio_real: string | null;
  fin_real: string | null;
  minutos_estimados: number;
  minutos_reales: number | null;
  desviacion_minutos: number | null;
  retraso_inicio_minutos: number | null;
  espera_minutos: number | null;
}

export interface RespuestaEmpleadas { empleadas: EmpleadaRendimiento[] }
export interface RespuestaCarga { dias: CargaDia[] }
export interface RespuestaCitas { citas: CitaRendimiento[] }
