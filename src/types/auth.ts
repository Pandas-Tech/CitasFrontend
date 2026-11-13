export type Rol = 'ADMIN' | 'EMPLEADO' | 'CLIENTE';

export interface Usuario {
    id_usuario: number;
    id_role: number;
    rol: Rol | string;
    nombre: string;
    apellido: string | null;
    correo: string;
    activo?: number;
}

export interface RespuestaLogin {
    mensaje: string;
    token: string;
    usuario: Usuario;
}

export interface RespuestaPerfil {
    usuario: Usuario;
}

export interface RespuestaError {
    mensaje?: string;
}
