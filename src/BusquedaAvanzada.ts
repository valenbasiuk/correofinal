import { ICorreoLectura } from "./ICorreoLectura";
import { Predicado } from "./Predicados";
import { crearVistaCorreo } from "./VistaCorreo";
import { coincideConTexto } from "./Busqueda";
import { asuntoContiene, contenidoContiene, remitenteContiene, destinatarioContiene } from "./predicadosCorreo";

export interface OpcionesBusquedaAvanzada {
  texto?: string;
  bandejas?: readonly import("./Buzon").NombreBandeja[];
  condicion?: Predicado<ICorreoLectura>;
  filtro?: string;
  asunto?: string;
  contenido?: string;
  remitente?: string;
  destinatario?: string;
  leido?: boolean;
  favorito?: boolean;
}

export function buscarAvanzado(
  correos: readonly ICorreoLectura[],
  opciones: OpcionesBusquedaAvanzada,
  filtroRegistrado?: Predicado<ICorreoLectura>
): ICorreoLectura[] {
  const predicados: Predicado<ICorreoLectura>[] = [];
  if (opciones.texto?.trim()) predicados.push(coincideConTexto(opciones.texto));
  if (opciones.asunto !== undefined) predicados.push(asuntoContiene(opciones.asunto));
  if (opciones.contenido !== undefined) predicados.push(contenidoContiene(opciones.contenido));
  if (opciones.remitente !== undefined) predicados.push(remitenteContiene(opciones.remitente));
  if (opciones.destinatario !== undefined) predicados.push(destinatarioContiene(opciones.destinatario));
  if (opciones.leido !== undefined) predicados.push((c) => c.getLeido() === opciones.leido);
  if (opciones.favorito !== undefined) predicados.push((c) => c.getFavorito() === opciones.favorito);
  if (filtroRegistrado !== undefined) predicados.push(filtroRegistrado);
  if (opciones.condicion !== undefined) predicados.push(opciones.condicion);
  if (predicados.length === 0) return [];
  const ids = new Set<number>();
  return correos.filter((correo) => {
    const vista = crearVistaCorreo(correo);
    if (!predicados.every((predicado) => predicado(vista))) return false;
    if (ids.has(correo.getId())) return false;
    ids.add(correo.getId());
    return true;
  }).map(crearVistaCorreo);
}
