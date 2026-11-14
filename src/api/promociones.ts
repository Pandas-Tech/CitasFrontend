import api from './api';
import type {
  NuevaPublicacion,
  Publicacion,
  RespuestaAdminPublicaciones,
  RespuestaPublicaciones,
} from '../types/promocion';

// Convierte las rutas guardadas en PostgreSQL en direcciones del backend.
// Las imágenes HTTPS anteriores también siguen funcionando.
export const resolverImagenPromocion = (ruta: string): string => {
  if (/^https?:\/\//i.test(ruta)) return ruta;
  const baseApi = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  const backend = new URL(baseApi, window.location.origin);
  return new URL(ruta, backend.origin).href;
};

const crearFormData = (publicacion: NuevaPublicacion, imagen: File | null): FormData => {
  const datos = new FormData();
  datos.append('nombre', publicacion.nombre);
  datos.append('tipo_publicacion', publicacion.tipo_publicacion);
  datos.append('fecha_inicio', publicacion.tipo_publicacion === 'PROMOCION' ? publicacion.fecha_inicio : '');
  datos.append('fecha_fin', publicacion.tipo_publicacion === 'PROMOCION' ? publicacion.fecha_fin : '');
  datos.append('descripcion', publicacion.descripcion);
  datos.append('costo', publicacion.costo);
  if (imagen) datos.append('imagen', imagen);
  return datos;
};

export const obtenerPromociones = async (): Promise<RespuestaPublicaciones> => {
  const { data } = await api.get<RespuestaPublicaciones>('/promociones');
  return data;
};

export const obtenerPromocionesAdmin = async (): Promise<Publicacion[]> => {
  const { data } = await api.get<RespuestaAdminPublicaciones>('/promociones/admin');
  return data.publicaciones;
};

export const crearPromocion = async (publicacion: NuevaPublicacion, imagen: File) => {
  const { data } = await api.post<{ publicacion: Publicacion }>(
    '/promociones', crearFormData(publicacion, imagen)
  );
  return data.publicacion;
};

export const actualizarPromocion = async (id: number, publicacion: NuevaPublicacion, imagen: File | null) => {
  const { data } = await api.put<{ publicacion: Publicacion }>(
    `/promociones/${id}`, crearFormData(publicacion, imagen)
  );
  return data.publicacion;
};

export const cambiarEstadoPromocion = async (id: number, activo: number) => {
  const { data } = await api.patch<{ publicacion: Publicacion }>(`/promociones/${id}/estado`, { activo });
  return data.publicacion;
};
