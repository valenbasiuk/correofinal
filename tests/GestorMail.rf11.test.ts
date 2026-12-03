import { describe, it, expect } from "vitest";
import { GestorMail } from "../src/GestorMail";
import { Contacto } from "../src/Contacto";
import { Filtro } from "../src/Filtro";
import { esFavorito, asuntoContiene } from "../src/predicadosCorreo";

describe("GestorMail búsqueda avanzada RF-11", () => {
  const ivan = new Contacto("Ivan", "ivan@gmail.com");
  const mariano = new Contacto("Mariano", "mariano@gmail.com");
  const externo = new Contacto("Externo", "externo@gmail.com");

  function crearGestor() {
    const gestor = new GestorMail();
    gestor.registrar(ivan);
    gestor.registrar(mariano);
    return gestor;
  }

  it("mantiene filtros separados y respeta el límite", () => {
    const gestor = crearGestor();
    gestor.registrarFiltro(ivan, new Filtro("Favoritos", esFavorito));

    expect(gestor.obtenerFiltro(ivan, "favoritos")?.getNombre()).toBe("Favoritos");
    expect(gestor.obtenerFiltro(mariano, "Favoritos")).toBeUndefined();

    for (let i = 1; i <= 4; i++) {
      gestor.registrarFiltro(ivan, new Filtro(`F${i}`, asuntoContiene("x")));
    }
    expect(() => gestor.registrarFiltro(ivan, new Filtro("Extra", esFavorito)))
      .toThrow("No se pueden registrar");
  });

  it("modifica y elimina filtros sin borrar correos", () => {
    const gestor = crearGestor();
    gestor.enviarNuevo(ivan, "Hola", "Texto", [mariano]);
    gestor.registrarFiltro(ivan, new Filtro("Hola", asuntoContiene("hola")));

    const modificado = gestor.modificarFiltro(ivan, "Hola",
      { nombre: "Saludo", condicion: asuntoContiene("texto") });

    expect(modificado.getNombre()).toBe("Saludo");
    expect(gestor.obtenerFiltro(ivan, "Hola")).toBeUndefined();
    expect(gestor.cantidad(ivan, "Enviados")).toBe(1);
    gestor.eliminarFiltro(ivan, "Saludo");
    expect(gestor.obtenerFiltro(ivan, "Saludo")).toBeUndefined();
  });

  it("busca por bandejas, texto y criterio compuesto sin duplicados", () => {
    const gestor = crearGestor();
    const correo = gestor.enviarNuevo(ivan, "Reunión UCP", "Martes",
      [mariano]);
    gestor.marcarComoFavorito(mariano, correo.getId());

    const resultado = gestor.buscarAvanzado(mariano, {
      bandejas: ["Entrada", "Entrada"],
      asunto: "Reunión",
      favorito: true,
    });

    expect(resultado).toHaveLength(1);
    expect(resultado[0].getId()).toBe(correo.getId());
  });

  it("excluye Eliminados por defecto y los incluye explícitamente", () => {
    const gestor = crearGestor();
    const correo = gestor.enviarNuevo(ivan, "Temporal", "Texto", [mariano]);
    gestor.eliminar(mariano, correo.getId());

    expect(gestor.buscarAvanzado(mariano, { asunto: "Temporal" })).toHaveLength(0);
    expect(gestor.buscarAvanzado(mariano, {
      bandejas: ["Eliminados"], asunto: "Temporal",
    })).toHaveLength(1);
  });

  it("rechaza filtros ajenos y búsquedas sin condiciones", () => {
    const gestor = crearGestor();
    gestor.registrarFiltro(ivan, new Filtro("Privado", esFavorito));

    expect(() => gestor.buscarAvanzado(mariano, { filtro: "Privado" }))
      .toThrow("No existe el filtro");
    expect(gestor.buscarAvanzado(mariano, {})).toEqual([]);
    expect(gestor.buscarAvanzado(mariano, { texto: " " })).toEqual([]);
  });

  it("recibe externamente solo si el usuario figura en destinatarios", () => {
    const gestor = crearGestor();

    const recibido = gestor.recibir(mariano, {
      asunto: "Externo",
      contenido: "Texto",
      remitente: externo,
    });
    expect(recibido.estaEnviado()).toBe(true);
    expect(() => gestor.recibir(mariano, {
      asunto: "Rechazado",
      contenido: "Texto",
      remitente: externo,
      destinatarios: [ivan],
    })).toThrow("no figura");
  });
});
