import { describe, it, expect } from "vitest";
import { Contacto } from "../src/Contacto";
import { Correo } from "../src/Correo";
import { crearVistaCorreo } from "../src/VistaCorreo";

describe("VistaCorreo", () => {
  it("expone snapshot sin mutadores ni referencias mutables", () => {
    const a = new Contacto("Ana", "ana@gmail.com"), b = new Contacto("Luis", "luis@gmail.com");
    const correo = new Correo(1, "Hola", "Texto", a, [b]);
    const vista = crearVistaCorreo(correo);
    correo.marcarComoLeido(); correo.setAsunto("Editado");
    expect(vista.getAsunto()).toBe("Hola");
    expect(vista.getLeido()).toBe(false);
    expect((vista as unknown as Record<string, unknown>)["marcarComoLeido"]).toBeUndefined();
    expect(() => (vista.getDestinatarios() as Contacto[]).push(a)).toThrow();
  });
});
