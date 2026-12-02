import {IContacto} from "./IContacto";
import {ICorreoLectura} from "./ICorreoLectura";

export interface ICorreo extends ICorreoLectura {
  // RF-08: estado de lectura
  marcarComoLeido(): void;
  marcarComoNoLeido(): void;
  marcarComoFavorito(): void;
  desmarcarComoFavorito(): void;
  validarParaEnvio(): string[];
  puedeEnviarse(): boolean;
  marcarComoEnviado(): void;
  setAsunto(asunto: string): void;
  setContenido(contenido: string): void;
  agregarDestinatario(destinatario: IContacto): void;
  quitarDestinatario(destinatario: IContacto): void;
  setDestinatarios(destinatarios: readonly IContacto[]): void;
}