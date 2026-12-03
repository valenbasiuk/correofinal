import { describe, it, expect } from "vitest";
import { Contacto } from "../src/Contacto";
import { Correo } from "../src/Correo";
import { buscarAvanzado } from "../src/BusquedaAvanzada";
import { esFavorito } from "../src/predicadosCorreo";

describe("Búsqueda avanzada", () => {
  const remitente = new Contacto("Ana UCP", "ana@ucp.edu.ar");
  const destinatario = new Contacto("Luis", "luis@gmail.com");
  const correo = new Correo(1, "Examen final", "Contenido importante",
    remitente, [destinatario]);
  correo.marcarComoLeido();
  correo.marcarComoFavorito();

  it("combina texto asunto contenido remitente destinatario lectura favorito", () => {
    expect(buscarAvanzado([correo], { texto: "examen" })).toHaveLength(1);
    expect(buscarAvanzado([correo], { asunto: "Examen" })).toHaveLength(1);
    expect(buscarAvanzado([correo], { contenido: "importante" })).toHaveLength(1);
    expect(buscarAvanzado([correo], { remitente: "Ana" })).toHaveLength(1);
    expect(buscarAvanzado([correo], { destinatario: "Luis" })).toHaveLength(1);
    expect(buscarAvanzado([correo], { leido: true })).toHaveLength(1);
    expect(buscarAvanzado([correo], { favorito: true })).toHaveLength(1);
  });

  it("acepta filtro registrado y predicado compuesto", () => {
    expect(buscarAvanzado([correo], { filtro: "Favoritos" }, esFavorito)).toHaveLength(1);
    expect(buscarAvanzado([correo], {
      condicion: (item) => item.getAsunto().includes("Examen"),
    })).toHaveLength(1);
  });

  it("deduplica por id y devuelve vistas independientes", () => {
    const resultado = buscarAvanzado([correo, correo], {
      asunto: "Examen",
      contenido: "Contenido",
      remitente: "UCP",
      destinatario: "gmail",
      leido: true,
      favorito: true,
    });
    expect(resultado).toHaveLength(1);
    expect(Object.isFrozen(resultado[0])).toBe(true);
  });

  it("devuelve vacío sin condiciones o con texto vacío", () => {
    expect(buscarAvanzado([correo], {})).toEqual([]);
    expect(buscarAvanzado([correo], { texto: " " })).toEqual([]);
  });

  it("rechaza opciones que no coinciden", () => {
    expect(buscarAvanzado([correo], { asunto: "No existe" })).toEqual([]);
    expect(buscarAvanzado([correo], { leido: false })).toEqual([]);
  });
});
