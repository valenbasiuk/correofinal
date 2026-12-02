import { describe, it, expect } from "vitest";
import { Contacto } from "../src/Contacto";
import { Correo } from "../src/Correo";
import type { ICorreo } from "../src/ICorreo";
import type { ICorreoLectura } from "../src/ICorreoLectura";
import { Filtro } from "../src/Filtro";
import { Buzon } from "../src/Buzon";
import { buscarCorreos } from "../src/Busqueda";
import { listarAsuntos, filtrarCorreos, resumirCorreos, contarPorRemitente } from "../src/Estadisticas";

describe("Encapsulamiento de predicados y LSP", () => {
  const ana = new Contacto("Ana", "ana@gmail.com"), luis = new Contacto("Luis", "luis@gmail.com");

  it("impide mutar el correo desde un predicado en runtime", () => {
    const buzon = new Buzon();
    const correo = new Correo(1, "Asunto", "Contenido", ana, [luis]);
    correo.marcarComoFavorito();
    buzon.recibir(correo);
    const mutador = (c: ICorreoLectura) => { (c as ICorreo).marcarComoLeido(); return true; };
    expect(() => new Filtro("M", mutador).cumple(correo)).toThrow();
    expect(() => filtrarCorreos([correo], mutador)).toThrow();
    expect(() => buzon.favoritos(mutador)).toThrow();
    expect(correo.getLeido()).toBe(false);
  });

  it("acepta cualquier implementación de ICorreoLectura (LSP)", () => {
    const alt: ICorreoLectura = {
      getId: () => 9, getAsunto: () => "LSP", getContenido: () => "Ok", getRemitente: () => ana,
      getDestinatarios: () => [luis], getLeido: () => true, getFavorito: () => false, estaEnviado: () => true,
    };
    expect(buscarCorreos([alt], "LSP")).toEqual([alt]);
    expect(listarAsuntos([alt])).toEqual(["LSP"]);
    expect(resumirCorreos([alt])).toEqual({ total: 1, leidos: 1, noLeidos: 0 });
    expect(contarPorRemitente([alt]).get("ana@gmail.com")).toBe(1);
  });
});
