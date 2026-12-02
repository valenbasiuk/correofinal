import { IContacto } from "./IContacto";
import { ICorreo } from "./ICorreo";
import { Buzon } from "./Buzon";
import { Agenda } from "./Agenda";
import { RegistroFiltros } from "./RegistroFiltros";

/** Agrupa los recursos propios de un usuario registrado mediante composición. */
export class CuentaCorreo {
  private readonly _contacto: IContacto;
  private readonly _buzon = new Buzon();
  private readonly _agenda = new Agenda();
  private readonly _filtros = new RegistroFiltros();

  constructor(contacto: IContacto) {
    if (!contacto) throw new Error("El contacto identificador es obligatorio");
    this._contacto = contacto;
  }

  getContacto(): IContacto { return this._contacto; }
  getEmailNormalizado(): string { return this._contacto.getEmail().trim().toLowerCase(); }
  getBuzon(): Buzon { return this._buzon; }
  getAgenda(): Agenda { return this._agenda; }
  getFiltros(): RegistroFiltros { return this._filtros; }

  obtenerCorreo(idCorreo: number): ICorreo {
    const correo = this._buzon.obtenerPorId(idCorreo);
    if (correo === undefined) {
      throw new Error(`El correo ${idCorreo} no pertenece a la cuenta ${this.getEmailNormalizado()}`);
    }
    return correo;
  }
}

