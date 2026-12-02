import { IContacto } from "./IContacto";

export interface ICorreoLectura {
  getId(): number;
  getAsunto(): string;
  getContenido(): string;
  getRemitente(): IContacto;
  getDestinatarios(): readonly IContacto[];
  getLeido(): boolean;
  getFavorito(): boolean;
  estaEnviado(): boolean;
}

