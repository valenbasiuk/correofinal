import { ICorreoLectura } from "./ICorreoLectura";

/** Crea una vista inmutable de solo lectura con el estado actual del correo. */
export function crearVistaCorreo(correo: ICorreoLectura): ICorreoLectura {
  const id = correo.getId();
  const asunto = correo.getAsunto();
  const contenido = correo.getContenido();
  const remitente = correo.getRemitente();
  const destinatarios = Object.freeze([...correo.getDestinatarios()]);
  const leido = correo.getLeido();
  const favorito = correo.getFavorito();
  const enviado = correo.estaEnviado();
  return Object.freeze({
    getId: () => id,
    getAsunto: () => asunto,
    getContenido: () => contenido,
    getRemitente: () => remitente,
    getDestinatarios: () => destinatarios,
    getLeido: () => leido,
    getFavorito: () => favorito,
    estaEnviado: () => enviado,
  });
}

