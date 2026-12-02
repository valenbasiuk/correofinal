import {ICorreo} from "./ICorreo";
import {IContacto} from "./IContacto";
import {Correo} from "./Correo";
import {Buzon} from "./Buzon";
import {NombreBandeja} from "./Buzon";
import {CuentaCorreo} from "./CuentaCorreo";
import {ICorreoLectura} from "./ICorreoLectura";
import {crearVistaCorreo} from "./VistaCorreo";
import {Contacto} from "./Contacto";
import {Predicado} from "./Predicados";
import {Filtro} from "./Filtro";
import {ResumenCorreos} from "./Estadisticas";
import {buscarAvanzado, OpcionesBusquedaAvanzada} from "./BusquedaAvanzada";

// El gestor de mail es el sistema completo: tiene un Buzon por cada usuario
// registrado y es el único que reparte un correo enviado entre los buzones.
// Cada Buzon sigue manejando solo las bandejas de UNA persona.
export class GestorMail {
    // La clave es el email del usuario (ya viene normalizado por Contacto).
    private readonly _cuentas = new Map<string, CuentaCorreo>();

    // Da de alta a un usuario con su buzón propio (4 bandejas vacías).
    registrar(usuario: IContacto): Buzon {
        if (this.estaRegistrado(usuario)) {
            throw new Error(`El usuario ${usuario.getEmail()} ya está registrado`);
        }
        const _cuenta = new CuentaCorreo(usuario);
        this._cuentas.set(_cuenta.getEmailNormalizado(), _cuenta);
        return _cuenta.getBuzon();
    }

    estaRegistrado(usuario: IContacto): boolean {
        return this._cuentas.has(usuario.getEmail().trim().toLowerCase());
    }

    cantidadDeUsuarios(): number {
        return this._cuentas.size;
    }

    crearCorreo(usuario: IContacto, asunto: string, contenido: string, destinatarios: IContacto[]): ICorreoLectura {
        return this.redactar(usuario, asunto, contenido, destinatarios);
    }

    redactar(usuario: IContacto, asunto: string, contenido: string, destinatarios: IContacto[]): ICorreoLectura {
        const _cuenta = this.cuentaDe(usuario);
        const _borrador = _cuenta.getBuzon().redactar(_cuenta.getContacto(), asunto, contenido, destinatarios);
        return crearVistaCorreo(_borrador);
    }

    obtenerBorrador(usuario: IContacto, idCorreo: number): ICorreoLectura {
        const _cuenta = this.cuentaDe(usuario);
        const _correo = _cuenta.obtenerCorreo(idCorreo);
        if (_cuenta.getBuzon().ubicacionPorId(idCorreo) !== "Borradores") {
            throw new Error(`El correo ${idCorreo} no está en Borradores`);
        }
        return crearVistaCorreo(_correo);
    }

    listarBorradores(usuario: IContacto): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().listar("Borradores").map(crearVistaCorreo);
    }

    editarBorrador(usuario: IContacto, idCorreo: number, cambios: {
        asunto?: string; contenido?: string; destinatarios?: readonly IContacto[];
    }): ICorreoLectura {
        const _buzon = this.cuentaDe(usuario).getBuzon();
        const _ubicacion = _buzon.ubicacionPorId(idCorreo);
        if (_ubicacion === "Eliminados") throw new Error("Debe restaurarse el borrador antes de editarlo");
        if (_ubicacion !== "Borradores") throw new Error("Solo se pueden editar borradores");
        const _correo = _buzon.obtenerPorId(idCorreo);
        if (_correo === undefined || _correo.estaEnviado()) throw new Error("Solo se pueden editar borradores");
        if (cambios.destinatarios?.some((destinatario) => !destinatario)) {
            throw new Error("Destinatario inválido");
        }
        if (cambios.asunto !== undefined) _correo.setAsunto(cambios.asunto);
        if (cambios.contenido !== undefined) _correo.setContenido(cambios.contenido);
        if (cambios.destinatarios !== undefined) _correo.setDestinatarios(cambios.destinatarios);
        return crearVistaCorreo(_correo);
    }

    listar(usuario: IContacto, bandeja: NombreBandeja): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().listar(bandeja).map(crearVistaCorreo);
    }

    cantidad(usuario: IContacto, bandeja: NombreBandeja): number {
        return this.cuentaDe(usuario).getBuzon().cantidad(bandeja);
    }

    obtenerCorreo(usuario: IContacto, idCorreo: number): ICorreoLectura {
        return crearVistaCorreo(this.cuentaDe(usuario).obtenerCorreo(idCorreo));
    }

    ubicacion(usuario: IContacto, idCorreo: number): NombreBandeja | undefined {
        return this.cuentaDe(usuario).getBuzon().ubicacionPorId(idCorreo);
    }

    eliminar(usuario: IContacto, idCorreo: number): void {
        const _buzon = this.cuentaDe(usuario).getBuzon();
        _buzon.eliminar(this.cuentaDe(usuario).obtenerCorreo(idCorreo));
    }

    restaurar(usuario: IContacto, idCorreo: number): void {
        const _buzon = this.cuentaDe(usuario).getBuzon();
        _buzon.restaurar(this.cuentaDe(usuario).obtenerCorreo(idCorreo));
    }

    origen(usuario: IContacto, idCorreo: number): NombreBandeja | undefined {
        return this.cuentaDe(usuario).getBuzon().origenPorId(idCorreo);
    }

    agregarContacto(usuario: IContacto, contacto: Contacto): void {
        this.cuentaDe(usuario).getAgenda().agregar(contacto);
    }

    consultarContacto(usuario: IContacto, email: string): Contacto | undefined {
        return this.cuentaDe(usuario).getAgenda().consultar(email);
    }

    listarContactos(usuario: IContacto): readonly Contacto[] {
        return this.cuentaDe(usuario).getAgenda().listar();
    }

    modificarContacto(usuario: IContacto, email: string, cambios: {
        nombreCompleto?: string; email?: string;
    }): Contacto {
        return this.cuentaDe(usuario).getAgenda().modificar(email, cambios);
    }

    eliminarContacto(usuario: IContacto, email: string): void {
        this.cuentaDe(usuario).getAgenda().eliminar(email);
    }

    buscar(usuario: IContacto, texto: string): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().buscar(texto).map(crearVistaCorreo);
    }

    marcarComoLeido(usuario: IContacto, idCorreo: number): void {
        this.cuentaDe(usuario).obtenerCorreo(idCorreo).marcarComoLeido();
    }

    marcarComoNoLeido(usuario: IContacto, idCorreo: number): void {
        this.cuentaDe(usuario).obtenerCorreo(idCorreo).marcarComoNoLeido();
    }

    noLeidos(usuario: IContacto, bandeja: NombreBandeja): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().noLeidos(bandeja).map(crearVistaCorreo);
    }

    marcarComoFavorito(usuario: IContacto, idCorreo: number): void {
        this.cuentaDe(usuario).obtenerCorreo(idCorreo).marcarComoFavorito();
    }

    desmarcarComoFavorito(usuario: IContacto, idCorreo: number): void {
        this.cuentaDe(usuario).obtenerCorreo(idCorreo).desmarcarComoFavorito();
    }

    favoritos(usuario: IContacto, condicion?: Predicado<ICorreoLectura>): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().favoritos(condicion).map(crearVistaCorreo);
    }

    registrarFiltro(usuario: IContacto, filtro: Filtro): void {
        this.cuentaDe(usuario).getFiltros().registrar(filtro);
    }

    obtenerFiltro(usuario: IContacto, nombre: string): Filtro | undefined {
        return this.cuentaDe(usuario).getFiltros().obtener(nombre);
    }

    listarFiltros(usuario: IContacto): readonly Filtro[] {
        return this.cuentaDe(usuario).getFiltros().listar();
    }

    aplicarFiltro(usuario: IContacto, nombre: string,
        bandejas: readonly NombreBandeja[] = ["Entrada", "Enviados", "Borradores"]): ICorreoLectura[] {
        const _buzon = this.cuentaDe(usuario).getBuzon();
        const _ids = new Set<number>();
        return [...new Set(bandejas)].flatMap((bandeja) =>
            _buzon.filtrar(bandeja, this.cuentaDe(usuario).getFiltros().obtener(nombre)?.getPredicado()
                ?? (() => { throw new Error(`No existe el filtro "${nombre}"`); })))
            .filter((correo) => {
                if (_ids.has(correo.getId())) return false;
                _ids.add(correo.getId());
                return true;
            }).map(crearVistaCorreo);
    }

    modificarFiltro(usuario: IContacto, nombre: string, cambios: {
        nombre?: string; condicion?: Predicado<ICorreoLectura>;
    }): Filtro {
        return this.cuentaDe(usuario).getFiltros().modificar(nombre, cambios);
    }

    eliminarFiltro(usuario: IContacto, nombre: string): void {
        this.cuentaDe(usuario).getFiltros().eliminar(nombre);
    }

    asuntos(usuario: IContacto, bandeja: NombreBandeja): string[] {
        return this.cuentaDe(usuario).getBuzon().asuntos(bandeja);
    }

    filtrar(usuario: IContacto, bandeja: NombreBandeja,
        condicion: Predicado<ICorreoLectura>): ICorreoLectura[] {
        return this.cuentaDe(usuario).getBuzon().filtrar(bandeja, condicion).map(crearVistaCorreo);
    }

    resumen(usuario: IContacto, bandeja: NombreBandeja): ResumenCorreos {
        return this.cuentaDe(usuario).getBuzon().resumen(bandeja);
    }

    contarPorRemitente(usuario: IContacto, bandeja: NombreBandeja): Map<string, number> {
        const _correos = this.cuentaDe(usuario).getBuzon().listar(bandeja);
        const _totales = new Map<string, number>();
        for (const _correo of _correos) {
            const _email = _correo.getRemitente().getEmail();
            _totales.set(_email, (_totales.get(_email) ?? 0) + 1);
        }
        return _totales;
    }

    buscarAvanzado(usuario: IContacto, opciones: OpcionesBusquedaAvanzada): ICorreoLectura[] {
        const _cuenta = this.cuentaDe(usuario);
        const _buzon = _cuenta.getBuzon();
        const _bandejas = opciones.bandejas === undefined
            ? ["Entrada", "Enviados", "Borradores"] as const
            : [...new Set(opciones.bandejas)];
        const _correos = _bandejas.flatMap((bandeja) => _buzon.listar(bandeja));
        const _filtro = opciones.filtro === undefined
            ? undefined
            : _cuenta.getFiltros().obtener(opciones.filtro)?.getPredicado();
        if (opciones.filtro !== undefined && _filtro === undefined) {
            throw new Error(`No existe el filtro "${opciones.filtro}"`);
        }
        return buscarAvanzado(_correos, opciones, _filtro);
    }

    buzonDe(usuario: IContacto): Buzon {
        return this.cuentaDe(usuario).getBuzon();
    }

    private cuentaDe(usuario: IContacto): CuentaCorreo {
        const _cuenta = this._cuentas.get(usuario.getEmail().trim().toLowerCase());
        if (_cuenta === undefined) {
            throw new Error(`El usuario ${usuario.getEmail()} no está registrado`);
        }
        return _cuenta;
    }

    // Envío simulado entre usuarios:
    //  - el original queda en Enviados del remitente (o sale de Borradores);
    //  - cada destinatario registrado recibe SU copia en Entrada;
    //  - el remitente no se lo manda a sí mismo;
    //  - un destinatario que no está registrado es externo: no tiene buzón acá.
    // Se valida todo antes de mover algo, así si falla no queda nada a medias.
    enviar(correo: ICorreo): void;
    enviar(usuario: IContacto, idCorreo: number): void;
    enviar(usuarioOCorreo: IContacto | ICorreo, idCorreo?: number): void {
        if (idCorreo !== undefined) {
            if (!("getEmail" in usuarioOCorreo)) throw new Error("Usuario inválido");
            this.enviarPorId(usuarioOCorreo, idCorreo);
            return;
        }
        if (!("getRemitente" in usuarioOCorreo)) throw new Error("Correo inválido");
        const correo = usuarioOCorreo;
        const _buzonRemitente = this.buzonDe(correo.getRemitente());
        const _receptores = this.buzonesReceptores(correo);

        for (const _buzon of _receptores) {
            if (_buzon.ubicacion(correo) !== undefined) {
                throw new Error(`El correo ${correo.getId()} ya está en el buzón de un destinatario`);
            }
        }

        // Valida asunto y destinatarios y marca como enviado; si falla, corta acá.
        _buzonRemitente.enviar(correo);

        for (const _buzon of _receptores) {
            _buzon.recibir(this.copiaParaRecibir(correo));
        }
    }

    private enviarPorId(usuario: IContacto, idCorreo: number): void {
        const _cuenta = this.cuentaDe(usuario);
        const _correo = _cuenta.obtenerCorreo(idCorreo);
        const _ubicacion = _cuenta.getBuzon().ubicacionPorId(idCorreo);
        if (_ubicacion === "Eliminados") throw new Error("Debe restaurarse el correo antes de enviarlo");
        if (_ubicacion !== "Borradores") throw new Error("Solo se pueden enviar borradores");
        if (_correo.getRemitente().getEmail().trim().toLowerCase()
            !== _cuenta.getEmailNormalizado()) throw new Error("El remitente no coincide con la cuenta");
        if (_correo.validarParaEnvio().length > 0) {
            throw new Error(`No se puede enviar: ${_correo.validarParaEnvio().join(", ")}`);
        }
        const _receptores = this.buzonesReceptores(_correo);
        for (const _buzon of _receptores) {
            if (_buzon.ubicacion(_correo) !== undefined) {
                throw new Error(`El correo ${idCorreo} ya está en el buzón de un destinatario`);
            }
        }
        const _copias = _receptores.map(() => this.copiaParaRecibir(_correo));
        _cuenta.getBuzon().enviar(_correo);
        _receptores.forEach((_buzon, indice) => _buzon.recibir(_copias[indice]));
    }

    enviarNuevo(usuario: IContacto, asunto: string, contenido: string, destinatarios: IContacto[]): ICorreoLectura {
        const _cuenta = this.cuentaDe(usuario);
        const _correo = Correo.crear(asunto, contenido, _cuenta.getContacto(), destinatarios);
        const _receptores = this.buzonesReceptores(_correo);
        if (_correo.validarParaEnvio().length > 0) {
            throw new Error(`No se puede enviar: ${_correo.validarParaEnvio().join(", ")}`);
        }
        for (const _buzon of _receptores) {
            if (_buzon.ubicacion(_correo) !== undefined) throw new Error("El correo ya está en el buzón");
        }
        const _copias = _receptores.map(() => this.copiaParaRecibir(_correo));
        _cuenta.getBuzon().enviar(_correo);
        _receptores.forEach((_buzon, indice) => _buzon.recibir(_copias[indice]));
        return crearVistaCorreo(_correo);
    }

    recibir(usuario: IContacto, datosCorreo: {
        id?: number; asunto: string; contenido: string; remitente: IContacto; destinatarios?: IContacto[];
    }): ICorreoLectura {
        const _cuenta = this.cuentaDe(usuario);
        if (this.estaRegistrado(datosCorreo.remitente)) throw new Error("El remitente no puede ser un usuario interno");
        if (datosCorreo.asunto.trim() === "") throw new Error("El asunto es obligatorio");
        const _destinatarios = datosCorreo.destinatarios ?? [_cuenta.getContacto()];
        if (!_destinatarios.some((destinatario) => destinatario.getEmail().trim().toLowerCase()
            === _cuenta.getEmailNormalizado())) throw new Error("El usuario no figura entre los destinatarios");
        if (datosCorreo.id !== undefined && (!Number.isInteger(datosCorreo.id) || datosCorreo.id <= 0)) {
            throw new Error("El id debe ser entero positivo");
        }
        const _correo = datosCorreo.id === undefined
            ? Correo.crear(datosCorreo.asunto, datosCorreo.contenido, datosCorreo.remitente, _destinatarios)
            : new Correo(datosCorreo.id, datosCorreo.asunto, datosCorreo.contenido, datosCorreo.remitente, _destinatarios);
        if (_cuenta.getBuzon().ubicacionPorId(_correo.getId()) !== undefined) throw new Error("El id ya existe en el buzón");
        _correo.marcarComoEnviado();
        _cuenta.getBuzon().recibir(_correo);
        return crearVistaCorreo(_correo);
    }

    // Buzones de los destinatarios registrados, sin el del propio remitente.
    private buzonesReceptores(correo: ICorreo): Buzon[] {
        const _emailRemitente = correo.getRemitente().getEmail();
        return correo.getDestinatarios()
            .filter((_d) => _d.getEmail() !== _emailRemitente && this.estaRegistrado(_d))
            .map((_d) => this.buzonDe(_d));
    }

    // Cada destinatario recibe su propia copia (mismo id), así leer o marcar
    // como favorito un correo en un buzón no cambia el de las otras personas.
    private copiaParaRecibir(correo: ICorreo): Correo {
        const _copia = new Correo(
            correo.getId(),
            correo.getAsunto(),
            correo.getContenido(),
            correo.getRemitente(),
            [...correo.getDestinatarios()]
        );
        _copia.marcarComoEnviado();
        return _copia;
    }
}