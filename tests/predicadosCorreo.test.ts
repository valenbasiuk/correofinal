import { describe, it, expect } from "vitest";
import { Contacto } from "../src/Contacto";
import { Correo } from "../src/Correo";
import {
  asuntoContiene, contenidoContiene, remitenteDeDominio, remitenteEs,
  remitenteContiene, destinatarioEs, destinatarioContiene, noLeido, leido, esFavorito,
} from "../src/predicadosCorreo";

describe("Predicados de correo", () => {
  const remitente = new Contacto("Docente UCP", "docente@ucp.edu.ar");
  const destinatario = new Contacto("Alumno Uno", "alumno@gmail.com");
  const correo = new Correo(1, "Examen final", "Contenido importante",
    remitente, [destinatario]);

  it("evalúa asunto, contenido y estado", () => {
    expect(asuntoContiene("EXAMEN")(correo)).toBe(true);
    expect(contenidoContiene("importante")(correo)).toBe(true);
    expect(noLeido(correo)).toBe(true);
    expect(leido(correo)).toBe(false);
    expect(esFavorito(correo)).toBe(false);
  });

  it("evalúa remitente por dominio, email y texto", () => {
    expect(remitenteDeDominio("ucp.edu.ar")(correo)).toBe(true);
    expect(remitenteDeDominio("@ucp.edu.ar")(correo)).toBe(true);
    expect(remitenteEs(" DOCENTE@UCP.EDU.AR ")(correo)).toBe(true);
    expect(remitenteContiene("docente")(correo)).toBe(true);
    expect(remitenteContiene("ucp")(correo)).toBe(true);
  });

  it("evalúa destinatarios por email y texto", () => {
    expect(destinatarioEs("ALUMNO@GMAIL.COM")(correo)).toBe(true);
    expect(destinatarioContiene("Alumno")(correo)).toBe(true);
    expect(destinatarioContiene("gmail")(correo)).toBe(true);
    expect(destinatarioContiene("inexistente")(correo)).toBe(false);
  });

  it("refleja cambios dinámicos de lectura y favorito", () => {
    correo.marcarComoLeido();
    correo.marcarComoFavorito();
    expect(noLeido(correo)).toBe(false);
    expect(leido(correo)).toBe(true);
    expect(esFavorito(correo)).toBe(true);
  });
});
