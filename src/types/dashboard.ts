export interface ResumenCitas {
  citas_hoy: number;
  citas_proximas: number;
  citas_pendientes: number;
  citas_completadas: number;
}

export interface CitaProxima {
  id_cita: number;
  inicio: string;
  fin: string;
  servicio: string;
  empleado: string;
  cliente: string;
  estado: string;
}

export interface RespuestaDashboard {
  resumen: ResumenCitas;
  proximas_citas: CitaProxima[];
}
