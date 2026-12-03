import { ICorreoLectura } from './ICorreoLectura';
import { Predicado } from './Predicados';
import { crearVistaCorreo } from './VistaCorreo';

// Un filtro es un nombre + un predicado. NO guarda correos:
// evalúa los que le pasen en el momento de la consulta.
export class Filtro {
  private readonly _nombre: string;
  private readonly _predicado: Predicado<ICorreoLectura>;

  constructor(nombre: string, predicado: Predicado<ICorreoLectura>) {
    const n = nombre?.trim() ?? '';
    if (n.length === 0) {
      throw new Error('El filtro necesita un nombre');
    }
    this._nombre = n;
    this._predicado = predicado;
    Object.freeze(this);
  }

  getNombre(): string {
    return this._nombre;
  }

  // Permite reutilizar el predicado de un filtro para construir otros.
  getPredicado(): Predicado<ICorreoLectura> {
    return this._predicado;
  }

  cumple(correo: ICorreoLectura): boolean {
    return this._predicado(crearVistaCorreo(correo));
  }

  aplicar<T extends ICorreoLectura>(correos: readonly T[]): T[] {
    return correos.filter((correo) => this._predicado(crearVistaCorreo(correo)));
  }
}