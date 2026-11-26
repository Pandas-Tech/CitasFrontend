export interface EmpleadoAgenda {
  id_empleado: number;
  nombre: string;
  apellido: string | null;
  activo: number;
}

export interface ServicioAgenda {
  id_servicio: number;
  descripcion: string;
  duracion_minutos: number;
  duracion_formato: string;
  precio: string | number;
}

export interface CatalogosAgenda {
  empleados: EmpleadoAgenda[];
  servicios: ServicioAgenda[];
}

export interface HorarioLaboral {
  id_horario: number;
  id_empleado: number;
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  activo: number;
}

export interface DatosHorario {
  dia_semana: number;
  hora_inicio: string;
  hora_fin: string;
  activo: number;
}

export interface DatosRangoHorario {
  dia_desde: number;
  dia_hasta: number;
  hora_inicio: string;
  hora_fin: string;
}

export interface ResultadoRangoHorario {
  mensaje: string;
  creados: number;
  omitidos: number;
  dias_creados: number[];
  dias_omitidos: number[];
}

export interface BloqueoAgenda {
  id_bloqueo: number;
  id_empleado: number;
  inicio_local: string;
  fin_local: string;
  motivo: string;
  creado_en: string;
}

export interface DatosBloqueo {
  inicio: string;
  fin: string;
  motivo: string;
}

export interface HorarioDisponible {
  inicio: string;
  fin: string;
}


// Jornada diaria sin filtrar por servicio. Todas las horas ya vienen en la zona del salón.
export interface IntervaloJornada { inicio: string; fin: string; }
export interface TurnoJornada extends IntervaloJornada { id_horario: number; }
export interface CitaJornada extends IntervaloJornada {
  id_cita: number; servicio: string; estado: string;
}
export interface BloqueoJornada extends IntervaloJornada { id_bloqueo: number; motivo: string; }
export interface JornadaEmpleado {
  fecha: string; turnos: TurnoJornada[]; citas: CitaJornada[]; bloqueos: BloqueoJornada[];
}
