export interface Servicio {
  id_servicio: number;
  descripcion: string;
  duracion_minutos: number;
  duracion_formato: string;
  precio: string | number;
  activo: number;
  creado_en?: string;
}

export interface DatosServicio {
  descripcion: string;
  duracion_minutos: number;
  precio: string;
}
