import { describe, it, expect } from "vitest";
import { GestorMail } from "../src/GestorMail";
import { Contacto } from "../src/Contacto";
import { Filtro } from "../src/Filtro";
import { and, or, not } from "../src/Predicados";
import { asuntoContiene, contenidoContiene, noLeido } from "../src/predicadosCorreo";

describe("GestorMail", () => {
    const ivan = new Contacto("Ivan", "ivan@gmail.com");
    const mariano = new Contacto("Mariano", "mariano@gmail.com");
    const pepe = new Contacto("Pepe", "pepe@gmail.com");
    const carlos = new Contacto("Carlos", "carlos@gmail.com");

    function crearGestor(...usuarios: Contacto[]): GestorMail {
        const gestor = new GestorMail();
        usuarios.forEach((usuario) => gestor.registrar(usuario));
        return gestor;
    }

    it("registra usuarios y separa cuentas independientes", () => {
        const gestor = crearGestor(ivan, mariano);

        expect(gestor.estaRegistrado(ivan)).toBe(true);
        expect(gestor.estaRegistrado(mariano)).toBe(true);
        expect(gestor.cantidadDeUsuarios()).toBe(2);
        expect(() => gestor.registrar(new Contacto("Otro Ivan", "IVAN@gmail.com")))
            .toThrow("ya está registrado");
    });

    it("envía a tres destinatarios registrados y excluye autoenvío", () => {
        const gestor = crearGestor(ivan, mariano, pepe, carlos);
        const correo = gestor.enviarNuevo(ivan, "Reunión", "Texto",
            [mariano, pepe, carlos]);

        expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
        expect(gestor.cantidad(ivan, "Entrada")).toBe(0);
        [mariano, pepe, carlos].forEach((destinatario) =>
            expect(gestor.cantidad(destinatario, "Entrada")).toBe(1));
        expect(gestor.obtenerCorreo(ivan, correo.getId()).getAsunto()).toBe("Reunión");
    });

    it("mantiene respuesta, eliminación y bandejas independientes", () => {
        const gestor = crearGestor(ivan, mariano, pepe, carlos);
        const original = gestor.enviarNuevo(ivan, "Reunión", "Texto",
            [mariano, pepe, carlos]);
        gestor.enviarNuevo(mariano, "Re:", "Dale", [ivan]);
        gestor.eliminar(mariano, original.getId());

        expect(gestor.cantidad(mariano, "Entrada")).toBe(0);
        expect(gestor.cantidad(mariano, "Eliminados")).toBe(1);
        expect(gestor.cantidad(pepe, "Entrada")).toBe(1);
        expect(gestor.cantidad(carlos, "Entrada")).toBe(1);
        expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
    });

    it("aísla lectura y favoritos por cuenta", () => {
        const gestor = crearGestor(ivan, mariano, pepe);
        const correo = gestor.enviarNuevo(ivan, "Reunión", "Texto", [mariano, pepe]);
        const recibidoMariano = gestor.listar(mariano, "Entrada")[0];

        gestor.marcarComoLeido(mariano, recibidoMariano.getId());
        gestor.marcarComoFavorito(mariano, recibidoMariano.getId());

        expect(gestor.noLeidos(mariano, "Entrada")).toHaveLength(0);
        expect(gestor.favoritos(mariano)).toHaveLength(1);
        expect(gestor.noLeidos(pepe, "Entrada")).toHaveLength(1);
        expect(gestor.favoritos(pepe)).toHaveLength(0);
        expect(correo.getId()).toBeGreaterThan(0);
    });

    it("ignora destinatarios externos", () => {
        const gestor = crearGestor(ivan, mariano);
        const externo = new Contacto("Externo", "externo@otra.com");

        gestor.enviarNuevo(ivan, "Hola", "Texto", [mariano, externo]);

        expect(gestor.estaRegistrado(externo)).toBe(false);
        expect(gestor.cantidad(mariano, "Entrada")).toBe(1);
        expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
    });

    it("rechaza envío inválido sin cambios parciales", () => {
        const gestor = crearGestor(ivan, mariano);

        expect(() => gestor.enviarNuevo(ivan, " ", "Texto", [mariano]))
            .toThrow("El asunto es obligatorio");
        expect(gestor.cantidad(ivan, "Enviados")).toBe(0);
        expect(gestor.cantidad(mariano, "Entrada")).toBe(0);
    });

    it("envía un borrador y lo mueve a Enviados", () => {
        const gestor = crearGestor(ivan, mariano);
        const borrador = gestor.redactar(ivan, "", "", []);

        gestor.editarBorrador(ivan, borrador.getId(),
            { asunto: "Hola", destinatarios: [mariano] });
        gestor.enviar(ivan, borrador.getId());

        expect(gestor.cantidad(ivan, "Borradores")).toBe(0);
        expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
        expect(gestor.cantidad(mariano, "Entrada")).toBe(1);
    });

    it("no permite enviar dos veces el mismo borrador", () => {
        const gestor = crearGestor(ivan, mariano);
        const borrador = gestor.redactar(ivan, "Hola", "Texto", [mariano]);

        gestor.enviar(ivan, borrador.getId());

        expect(() => gestor.enviar(ivan, borrador.getId())).toThrow();
        expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
        expect(gestor.cantidad(mariano, "Entrada")).toBe(1);
    });

    it("devuelve snapshots que no pueden mutar originales", () => {
        const gestor = crearGestor(ivan, mariano);
        gestor.recibir(mariano, {
            asunto: "Hola", contenido: "Texto", remitente: new Contacto("Ext", "ext@correo.com"),
        });
        const recibido = gestor.listar(mariano, "Entrada")[0];

        expect(Object.isFrozen(recibido)).toBe(true);
    });

    it("envía cien correos y encuentra múltiplos de cinco", () => {
        const gestor = crearGestor(ivan, mariano);
        const pepeDestino = new Contacto("Pepe", "pepe100@gmail.com");
        gestor.registrar(pepeDestino);

        for (let i = 1; i <= 100; i++) {
            gestor.enviarNuevo(ivan,
                `Correo ${i}`,
                i % 5 === 0 ? "Multiplo de cinco" : "Correo normal",
                [mariano, pepeDestino]);
        }

        expect(gestor.cantidad(ivan, "Enviados")).toBe(100);
        expect(gestor.cantidad(mariano, "Entrada")).toBe(100);
        expect(gestor.cantidad(pepeDestino, "Entrada")).toBe(100);
        expect(gestor.buscar(mariano, "Correo 100").map((correo) => correo.getAsunto()))
            .toEqual(["Correo 100"]);

        const porContenido = gestor.buscar(mariano, "Multiplo de cinco");
        expect(porContenido).toHaveLength(20);
        expect(porContenido.map((correo) => correo.getAsunto())).toEqual(
            Array.from({ length: 20 }, (_, i) => `Correo ${(i + 1) * 5}`));

        const compuesto = and(
            asuntoContiene("Correo"),
            or(contenidoContiene("Multiplo"), contenidoContiene("Inexistente")),
            not(contenidoContiene("Correo normal")),
        );
        gestor.registrarFiltro(mariano, new Filtro("Multiplos", compuesto));
        const aplicados = gestor.aplicarFiltro(mariano, "Multiplos");
        expect(aplicados).toHaveLength(20);
        expect(aplicados.map((correo) => correo.getAsunto())).toEqual(
            Array.from({ length: 20 }, (_, i) => `Correo ${(i + 1) * 5}`));

        const primero = aplicados[0];
        gestor.marcarComoLeido(mariano, primero.getId());
        gestor.registrarFiltro(mariano, new Filtro("NoLeidos", and(compuesto, noLeido)));
        expect(gestor.aplicarFiltro(mariano, "NoLeidos")).toHaveLength(19);
        expect(gestor.noLeidos(pepeDestino, "Entrada")).toHaveLength(100);

        expect(gestor.asuntos(mariano, "Entrada")).toHaveLength(100);
        expect(gestor.filtrar(mariano, "Entrada", contenidoContiene("Multiplo"))).toHaveLength(20);
        expect(gestor.resumen(mariano, "Entrada")).toEqual({
            total: 100, leidos: 1, noLeidos: 99,
        });
        expect(gestor.contarPorRemitente(mariano, "Entrada").get(ivan.getEmail())).toBe(100);
    });
});
