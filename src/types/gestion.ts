export type RolGestion = 'ADMIN' | 'EMPLEADO' | 'CLIENTE';

export interface UsuarioGestion {
  id_usuario: number;
  id_role: number;
  rol: RolGestion;
  nombre: string;
  apellido: string | null;
  correo: string;
  activo: number;
  creado_en: string;
  id_cliente: number | null;
  id_empleado: number | null;
}

export interface FichaGestion {
  id_cliente?: number;
  id_empleado?: number;
  id_usuario: number | null;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  correo: string | null;
  activo: number;
  creado_en: string;
}

export interface DatosFicha {
  nombre: string;
  apellido: string;
  telefono: string;
}

export interface DatosUsuario {
  nombre: string;
  apellido: string;
  correo: string;
  password: string;
}

export interface NuevoUsuario extends DatosUsuario {
  rol: RolGestion;
  id_cliente?: number | null;
  id_empleado?: number | null;
}
