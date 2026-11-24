export interface Perfil {
  id: string;
  tipo: 'consumidor' | 'comerciante';
  nombre: string;
}

export interface Establecimiento {
  id: string;
  perfilId: string;
  nombre: string;
  ubicacion: {
    direccion: string;
    latitud: number;
    longitud: number;
  };
}

export interface Categoria {
  id: string;
  nombre: string;
}

export interface Oferta {
  id: string;
  establecimientoId: string;
  categoriaId: string;
  nombre: string;
  descripcion: string;
  precioOriginal: number;
  precioOferta: number;
  cantidadDisponible: number;
  horaLimiteRecogida: string;
  imagen: string;
  estado: 'publicada';
}

export interface Reserva {
  id: string;
  consumidorId: string;
  ofertaId: string;
  cantidad: number;
  precioUnitario: number;
  fechaReserva: string;
  codigoReserva: string;
  estado: 'pendiente' | 'cancelada' | 'completada';
}

export interface Preferencia {
  perfilId: string;
  categoriasFavoritas: string[];
  ofertasFavoritas: string[];
  notificacionesActivas: boolean;
}

export interface DatosAplicacion {
  perfiles: Perfil[];
  establecimientos: Establecimiento[];
  categorias: Categoria[];
  ofertas: Oferta[];
  reservas: Reserva[];
  preferencias: Preferencia[];
}
