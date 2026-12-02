import { ICorreoLectura } from './ICorreoLectura';
import { Filtro } from './Filtro';
import { Predicado } from './Predicados';

export const MAX_FILTROS = 5;

export class RegistroFiltros {
  // La clave es el nombre en minúsculas, para no repetir nombres.
  private readonly _filtros = new Map<string, Filtro>();

  registrar(filtro: Filtro): void {
    const clave = filtro.getNombre().toLowerCase();
    if (this._filtros.has(clave)) {
      throw new Error(`Ya existe un filtro llamado "${filtro.getNombre()}"`);
    }
    if (this._filtros.size >= MAX_FILTROS) {
      throw new Error(`No se pueden registrar más de ${MAX_FILTROS} filtros`);
    }
    this._filtros.set(clave, filtro);
  }

  obtener(nombre: string): Filtro | undefined {
    return this._filtros.get(nombre.trim().toLowerCase());
  }

  listar(): readonly Filtro[] {
    return [...this._filtros.values()];
  }

  modificar(nombre: string, cambios: { nombre?: string; condicion?: Predicado<ICorreoLectura> }): Filtro {
    const actual = this.obtener(nombre);
    if (actual === undefined) throw new Error(`No existe el filtro "${nombre}"`);
    const nuevoNombre = cambios.nombre?.trim() || actual.getNombre();
    if (nuevoNombre.trim().length === 0) throw new Error("El filtro necesita un nombre");
    if (nuevoNombre.toLowerCase() !== nombre.trim().toLowerCase() && this.obtener(nuevoNombre)) {
      throw new Error(`Ya existe un filtro llamado "${nuevoNombre}"`);
    }
    const reemplazo = new Filtro(nuevoNombre, cambios.condicion ?? actual.getPredicado());
    this._filtros.delete(nombre.trim().toLowerCase());
    this._filtros.set(nuevoNombre.toLowerCase(), reemplazo);
    return reemplazo;
  }

  eliminar(nombre: string): void {
    const clave = nombre.trim().toLowerCase();
    if (!this._filtros.has(clave)) throw new Error(`No existe el filtro "${nombre}"`);
    this._filtros.delete(clave);
  }

  // Aplica un filtro registrado sobre cualquier colección de correos.
  aplicar(nombre: string, correos: readonly ICorreoLectura[]): ICorreoLectura[] {
    const filtro = this.obtener(nombre);
    if (filtro === undefined) {
      throw new Error(`No existe el filtro "${nombre}"`);
    }
    return filtro.aplicar(correos);
  }
}