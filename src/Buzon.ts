import {ICorreo} from "./ICorreo";
import {ICorreoLectura} from "./ICorreoLectura";
import {crearVistaCorreo} from "./VistaCorreo";
import {IContacto} from "./IContacto";
import {Correo} from "./Correo";
import {Bandeja} from "./Bandeja";
import {buscarCorreos} from "./Busqueda";
import {noLeido} from "./predicadosCorreo";
import {Predicado} from "./Predicados";
import {listarAsuntos, filtrarCorreos, resumirCorreos, ResumenCorreos} from "./Estadisticas";

export type NombreBandeja = "Entrada" | "Enviados" | "Borradores" | "Eliminados";

// El buzón es el único que mueve correos entre bandejas.
// Las bandejas no se exponen hacia afuera, así nadie puede agregar
// un correo a una bandeja salteándose las reglas del dominio.
export class Buzon {
    private readonly _bandejas: Map<NombreBandeja, Bandeja>;
    // Para cada correo eliminado (por id), la bandeja de la que vino.
    private readonly _origenes = new Map<number, NombreBandeja>();

    constructor() {
        this._bandejas = new Map<NombreBandeja, Bandeja>([
            ["Entrada", new Bandeja("Entrada")],
            ["Enviados", new Bandeja("Enviados")],
            ["Borradores", new Bandeja("Borradores")],
            ["Eliminados", new Bandeja("Eliminados")],
        ]);
    }

    listar(nombre: NombreBandeja): readonly ICorreo[] {
        return this.bandeja(nombre).listar();
    }

    cantidad(nombre: NombreBandeja): number {
        return this.bandeja(nombre).cantidad();
    }

    // Búsqueda de texto libre en la Bandeja de Entrada (RF-04).
    buscar(texto: string): ICorreo[] {
        return buscarCorreos(this.listar("Entrada"), texto);
    }

// RF-08: correos no leídos de una bandeja. Filtra en el momento de la
    // consulta, así el resultado siempre refleja el estado actual de cada correo.
    noLeidos(nombre: NombreBandeja): ICorreo[] {
        return this.listar(nombre).filter(noLeido);
    }
    
    // RF-10 (map): lista de asuntos de una bandeja.
    asuntos(nombre: NombreBandeja): string[] {
        return listarAsuntos(this.listar(nombre));
    }

    // RF-10 (filter): correos de una bandeja que cumplen una condición.
    filtrar(nombre: NombreBandeja, condicion: Predicado<ICorreoLectura>): ICorreoLectura[] {
        return filtrarCorreos(this.listar(nombre), condicion);
    }

    // RF-09: la vista reúne favoritos sin incluir los correos eliminados.
    favoritos(condicion?: Predicado<ICorreoLectura>): ICorreoLectura[] {
        return (["Entrada", "Enviados", "Borradores"] as const)
            .flatMap((nombre) => this.listar(nombre))
            .filter((correo) => correo.getFavorito() && (condicion === undefined || condicion(crearVistaCorreo(correo))));
    }

    // RF-10 (reduce): total, leídos y no leídos de una bandeja.
    resumen(nombre: NombreBandeja): ResumenCorreos {
        return resumirCorreos(this.listar(nombre));
    }
    // En qué bandeja está el correo, o undefined si no está en el buzón.
    ubicacion(correo: ICorreo): NombreBandeja | undefined {
        return this.ubicacionPorId(correo.getId());
    }

    ubicacionPorId(idCorreo: number): NombreBandeja | undefined {
        for (const [_nombre, _bandeja] of this._bandejas) {
            if (_bandeja.listar().some((_c) => _c.getId() === idCorreo)) return _nombre;
        }
        return undefined;
    }

    obtenerPorId(idCorreo: number): ICorreo | undefined {
        for (const _bandeja of this._bandejas.values()) {
            const _encontrado = _bandeja.listar().find((_c) => _c.getId() === idCorreo);
            if (_encontrado !== undefined) return _encontrado;
        }
        return undefined;
    }

    // Un correo que llega de afuera va a Entrada.
    recibir(correo: ICorreo): void {
        this.verificarQueNoEsteEnElBuzon(correo);
        this.bandeja("Entrada").agregar(correo);
    }

    // Un borrador puede estar incompleto, pero no puede estar ya enviado.
    guardarBorrador(correo: ICorreo): void {
        if (correo.estaEnviado()) {
            throw new Error("Un correo enviado no puede guardarse como borrador");
        }
        this.verificarQueNoEsteEnElBuzon(correo);
        this.bandeja("Borradores").agregar(correo);
    }

    // Crea un borrador nuevo, con id único, y lo deja en Borradores (RF-07).
    redactar(remitente: IContacto, asunto: string, contenido: string, destinatarios: IContacto[]): Correo {
        const _borrador = Correo.crear(asunto, contenido, remitente, destinatarios);
        this.guardarBorrador(_borrador);
        return _borrador;
    }

    // Envío simulado (RF-02). Se puede enviar un correo nuevo o un borrador.
    // marcarComoEnviado valida remitente, asunto y destinatarios, y falla si
    // ya se envió; como se llama antes de mover nada, si falla el buzón queda igual.
    enviar(correo: ICorreo): void {
        const _actual = this.ubicacion(correo);
        if (_actual === "Enviados") {
            throw new Error(`El correo ${correo.getId()} ya fue enviado`);
        }
        if (_actual !== undefined && _actual !== "Borradores") {
            throw new Error(`No se puede enviar un correo de la bandeja "${_actual}"`);
        }

        correo.marcarComoEnviado();

        if (_actual === "Borradores") {
            this.bandeja("Borradores").quitar(correo);
        }
        this.bandeja("Enviados").agregar(correo);
    }

    // Eliminación lógica (RF-06): el correo pasa a Eliminados y se recuerda
    // su bandeja de origen para poder restaurarlo después.
    eliminar(correo: ICorreo): void {
        const _actual = this.ubicacion(correo);
        if (_actual === undefined) {
            throw new Error(`El correo ${correo.getId()} no está en el buzón`);
        }
        if (_actual === "Eliminados") {
            throw new Error(`El correo ${correo.getId()} ya está eliminado`);
        }

        this.bandeja(_actual).quitar(correo); //
        this.bandeja("Eliminados").agregar(correo);
        this._origenes.set(correo.getId(), _actual);
    }

    // Devuelve un correo eliminado a la bandeja de la que vino.
    restaurar(correo: ICorreo): void {
        const _origen = this.origen(correo);
        if (this.ubicacion(correo) !== "Eliminados" || _origen === undefined) {
            throw new Error(`El correo ${correo.getId()} no está en Eliminados`);
        }

        this.bandeja("Eliminados").quitar(correo);
        this.bandeja(_origen).agregar(correo);
        this._origenes.delete(correo.getId());
    }

    // Bandeja de la que vino un correo eliminado, o undefined si no está eliminado.
    origen(correo: ICorreo): NombreBandeja | undefined {
        return this.origenPorId(correo.getId());
    }

    origenPorId(idCorreo: number): NombreBandeja | undefined {
        return this._origenes.get(idCorreo);
    }

    private bandeja(nombre: NombreBandeja): Bandeja {
        return this._bandejas.get(nombre)!;
    }

    // Cada correo pertenece a una sola bandeja a la vez.
    private verificarQueNoEsteEnElBuzon(correo: ICorreo): void {
        const _actual = this.ubicacion(correo);
        if (_actual !== undefined) {
            throw new Error(`El correo ${correo.getId()} ya está en la bandeja "${_actual}"`);
        }
    }
}
