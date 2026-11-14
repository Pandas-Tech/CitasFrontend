export type TipoPublicacion = 'PROMOCION' | 'DISENO';

export interface Publicacion {
  id_promocion: number;
  nombre: string;
  tipo_publicacion: TipoPublicacion;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  descripcion: string;
  imagen_url: string;
  costo: string | number | null;
  activo?: number;
  creado_en: string;
}

export interface NuevaPublicacion {
  nombre: string;
  tipo_publicacion: TipoPublicacion;
  fecha_inicio: string;
  fecha_fin: string;
  descripcion: string;
  costo: string;
}

export interface RespuestaPublicaciones {
  promociones: Publicacion[];
  disenos: Publicacion[];
}

export interface RespuestaAdminPublicaciones {
  publicaciones: Publicacion[];
}
