import { describe, it, expect } from "vitest";
import { GestorMail } from "../src/GestorMail";
import { Contacto } from "../src/Contacto";
import { Filtro } from "../src/Filtro";
import { asuntoContiene, esFavorito } from "../src/predicadosCorreo";

describe("GestorMail requerimientos originales", () => {
  const ivan = new Contacto("Ivan", "ivan@gmail.com");
  const mariano = new Contacto("Mariano", "mariano@gmail.com");
  const pepe = new Contacto("Pepe", "pepe@gmail.com");

  function crear(): GestorMail {
    const gestor = new GestorMail();
    gestor.registrar(ivan);
    gestor.registrar(mariano);
    return gestor;
  }

  it("RF-01 y RF-07 crean, editan y consultan borradores", () => {
    const gestor = crear();
    const creado = gestor.crearCorreo(ivan, "Inicial", "", [mariano]);
    const editado = gestor.editarBorrador(ivan, creado.getId(),
      { asunto: "Editado", contenido: "Texto", destinatarios: [mariano] });

    expect(editado.getAsunto()).toBe("Editado");
    expect(gestor.obtenerBorrador(ivan, creado.getId()).getContenido()).toBe("Texto");
    expect(gestor.listarBorradores(ivan)).toHaveLength(1);
    expect(gestor.ubicacion(ivan, creado.getId())).toBe("Borradores");

    expect(() => gestor.obtenerBorrador(ivan, 999)).toThrow("no pertenece");
    expect(() => gestor.editarBorrador(ivan, creado.getId(), { destinatarios: [] }))
      .not.toThrow();
  });

  it("RF-06 elimina restaura obtiene y conserva el origen", () => {
    const gestor = crear();
    const correo = gestor.enviarNuevo(ivan, "Hola", "Contenido", [mariano]);

    gestor.eliminar(ivan, correo.getId());
    expect(gestor.ubicacion(ivan, correo.getId())).toBe("Eliminados");
    expect(gestor.origen(ivan, correo.getId())).toBe("Enviados");
    expect(() => gestor.editarBorrador(ivan, correo.getId(), { asunto: "Cambio" }))
      .toThrow("Debe restaurarse");

    gestor.restaurar(ivan, correo.getId());
    expect(gestor.ubicacion(ivan, correo.getId())).toBe("Enviados");
    expect(gestor.origen(ivan, correo.getId())).toBeUndefined();
    expect(gestor.obtenerCorreo(ivan, correo.getId()).getContenido()).toBe("Contenido");
  });

  it("RF-03 gestiona contactos sin alterar agendas ajenas", () => {
    const gestor = crear();
    gestor.registrar(pepe);
    gestor.agregarContacto(ivan, pepe);

    expect(gestor.consultarContacto(ivan, "PEPE@gmail.com")).toBe(pepe);
    expect(gestor.listarContactos(ivan)).toHaveLength(1);
    expect(gestor.listarContactos(mariano)).toHaveLength(0);

    const modificado = gestor.modificarContacto(ivan, pepe.getEmail(),
      { nombreCompleto: "José", email: "jose@gmail.com" });
    expect(modificado.getNombreCompleto()).toBe("José");
    gestor.eliminarContacto(ivan, "jose@gmail.com");
    expect(gestor.consultarContacto(ivan, "jose@gmail.com")).toBeUndefined();

    expect(() => gestor.agregarContacto(ivan, new Contacto("Pepe", "jose@gmail.com")))
      .not.toThrow();
  });

  it("RF-08 y RF-09 marcan lectura favoritos y no leen", () => {
    const gestor = crear();
    const recibido = gestor.recibir(mariano, {
      asunto: "Lectura", contenido: "Texto",
      remitente: new Contacto("Externo", "externo@gmail.com"),
    });

    gestor.marcarComoLeido(mariano, recibido.getId());
    gestor.marcarComoFavorito(mariano, recibido.getId());
    expect(gestor.noLeidos(mariano, "Entrada")).toHaveLength(0);
    expect(gestor.favoritos(mariano)).toHaveLength(1);

    gestor.marcarComoNoLeido(mariano, recibido.getId());
    gestor.desmarcarComoFavorito(mariano, recibido.getId());
    expect(gestor.noLeidos(mariano, "Entrada")).toHaveLength(1);
    expect(gestor.favoritos(mariano)).toHaveLength(0);
  });

  it("RF-05 registra aplica modifica y elimina filtros por cuenta", () => {
    const gestor = crear();
    gestor.enviarNuevo(ivan, "Asunto", "Texto", [mariano]);
    gestor.registrarFiltro(ivan, new Filtro("Asuntos", asuntoContiene("Asunto")));

    expect(gestor.obtenerFiltro(ivan, "asuntos")?.getNombre()).toBe("Asuntos");
    expect(gestor.listarFiltros(ivan)).toHaveLength(1);
    expect(gestor.aplicarFiltro(ivan, "Asuntos")).toHaveLength(1);

    gestor.modificarFiltro(ivan, "Asuntos", { nombre: "Favoritos", condicion: esFavorito });
    expect(gestor.obtenerFiltro(ivan, "Asuntos")).toBeUndefined();
    gestor.eliminarFiltro(ivan, "Favoritos");
    expect(gestor.listarFiltros(ivan)).toHaveLength(0);

    expect(() => gestor.aplicarFiltro(ivan, "Inexistente")).toThrow("No existe el filtro");
  });

  it("RF-10 calcula asuntos filtros resumen y remitentes", () => {
    const gestor = crear();
    gestor.enviarNuevo(ivan, "Uno", "Texto uno", [mariano]);
    gestor.enviarNuevo(ivan, "Dos", "Texto dos", [mariano]);
    const filtrados = gestor.filtrar(ivan, "Enviados", asuntoContiene("Uno"));

    expect(gestor.asuntos(ivan, "Enviados")).toEqual(["Uno", "Dos"]);
    expect(filtrados).toHaveLength(1);
    expect(gestor.resumen(ivan, "Enviados")).toEqual({
      total: 2, leidos: 0, noLeidos: 2,
    });
    expect(gestor.contarPorRemitente(ivan, "Enviados").get(ivan.getEmail())).toBe(2);
  });

  it("rechaza usuarios, correos y operaciones de cuenta inválidas", () => {
    const gestor = crear();
    const externo = new Contacto("Ext", "ext@gmail.com");

    expect(() => gestor.listar(externo, "Entrada")).toThrow("no está registrado");
    expect(() => gestor.obtenerCorreo(ivan, 999)).toThrow("no pertenece");
    expect(() => gestor.eliminar(ivan, 999)).toThrow("no pertenece");
    expect(() => gestor.recibir(ivan, {
      asunto: "Externo", contenido: "Texto", remitente: mariano,
    })).toThrow("usuario interno");
    expect(() => gestor.agregarContacto(ivan,
      new Contacto("Repetido", ivan.getEmail()))).not.toThrow();
  });
});
