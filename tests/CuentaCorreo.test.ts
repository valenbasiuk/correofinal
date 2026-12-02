import { describe, it, expect } from "vitest";
import { Contacto } from "../src/Contacto";
import { Correo } from "../src/Correo";
import { CuentaCorreo } from "../src/CuentaCorreo";
import { Filtro } from "../src/Filtro";
import { esFavorito } from "../src/predicadosCorreo";

describe("CuentaCorreo", () => {
  const ivan = new Contacto("Ivan", "Ivan@Gmail.com");
  const mariano = new Contacto("Mariano", "mariano@gmail.com");

  it("compone buzón, agenda y registro de filtros propios e independientes", () => {
    const c1 = new CuentaCorreo(ivan);
    const c2 = new CuentaCorreo(mariano);

    expect(c1.getEmailNormalizado()).toBe("ivan@gmail.com");
    c1.getAgenda().agregar(mariano);
    c1.getFiltros().registrar(new Filtro("Fav", esFavorito));
    const borrador = c1.getBuzon().redactar(ivan, "Hola", "Texto", [mariano]);

    expect(c2.getAgenda().cantidad()).toBe(0);
    expect(c2.getFiltros().listar()).toEqual([]);
    expect(c2.getBuzon().cantidad("Borradores")).toBe(0);
    expect(c1.obtenerCorreo(borrador.getId())).toBe(borrador);
  });

  it("falla si falta contacto o el correo no pertenece a la cuenta", () => {
    expect(() => new CuentaCorreo(undefined as unknown as Contacto)).toThrow("obligatorio");
    const c1 = new CuentaCorreo(ivan);
    new CuentaCorreo(mariano).getBuzon().recibir(new Correo(99, "A", "B", ivan, [mariano]));

    expect(() => c1.obtenerCorreo(99)).toThrow("no pertenece a la cuenta");
  });
});

