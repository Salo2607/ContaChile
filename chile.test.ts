import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  applyPercentage,
  assertValidRoundingPolicy,
  calculateRutDv,
  cleanRut,
  formatCLP,
  formatDateCL,
  formatRut,
  isValidRut,
  parseCLPInput,
  roundWithPolicy,
  toDecimal,
  type RoundingModeKey,
} from "../../src/lib/utils/chile";

describe("Validación y formato de RUT chileno", () => {
  it("limpia correctamente un RUT", () => {
    expect(cleanRut("12.345.678-k")).toBe("12345678K");
  });

  it("calcula el dígito verificador correctamente", () => {
    expect(calculateRutDv("11111111")).toBe("1");
    expect(calculateRutDv("76086428")).toBe("5");
    expect(calculateRutDv("1")).toBe("9");
  });

  it("acepta RUTs válidos en límites inferiores, medios y superiores", () => {
    expect(isValidRut("1-9")).toBe(true); // Límite inferior con guion (1 dígito + DV)
    expect(isValidRut("19")).toBe(true); // Límite inferior compacto
    expect(isValidRut("11.111.111-1")).toBe(true);
    expect(isValidRut("76.086.428-5")).toBe(true);
    expect(isValidRut("76086428-5")).toBe(true);
    expect(isValidRut("760864285")).toBe(true);
    expect(isValidRut("111.111.111-4")).toBe(true); // Límite superior (9 dígitos + DV)
  });

  it("rechaza RUTs fuera de límites, mal agrupados o anómalos", () => {
    expect(isValidRut("1")).toBe(false); // Solo 1 carácter (bajo el mínimo)
    expect(isValidRut("1.111.111.111-1")).toBe(false); // 10 dígitos de cuerpo (sobre el máximo)
    expect(isValidRut("1111111111-1")).toBe(false); // 10 dígitos sin puntos
    expect(isValidRut("11111111111")).toBe(false); // 11 caracteres compactos
    expect(isValidRut("11.11.111-1")).toBe(false);
    expect(isValidRut("7.60.86428-5")).toBe(false);
    expect(isValidRut(".76.086.428-5")).toBe(false);
    expect(isValidRut("76.086.4285")).toBe(false);
    expect(isValidRut("11.111.111--1")).toBe(false);
    expect(isValidRut("11.111.111-1A")).toBe(false);
    expect(isValidRut("00.000.000-0")).toBe(false);
    expect(isValidRut("")).toBe(false);
    expect(isValidRut("   ")).toBe(false);
    expect(isValidRut("abc")).toBe(false);
  });

  it("separa formateo de validación", () => {
    expect(formatRut("760864285")).toBe("76.086.428-5");
    expect(formatRut("10000000k")).toBe("10.000.000-K");
  });
});

describe("Precisión contable, parseo es-CL y políticas de redondeo", () => {
  it("convierte formato interno canónico con toDecimal sin ambigüedad", () => {
    expect(toDecimal("1000").toString()).toBe("1000");
    expect(toDecimal("1000.50").toString()).toBe("1000.5");
    expect(toDecimal("-250000.75").toString()).toBe("-250000.75");
    expect(toDecimal(new Decimal("999999999999.99")).toString()).toBe("999999999999.99");
    expect(toDecimal("1.000").toString()).toBe("1");
    expect(() => toDecimal("")).toThrow();
    expect(() => toDecimal("1,000")).toThrow();
    expect(() => toDecimal("abc")).toThrow();
  });

  it("convierte entradas de formulario chileno incluyendo negativos con $", () => {
    expect(parseCLPInput("$1.000.000").toString()).toBe("1000000");
    expect(parseCLPInput("$ 1.000.000").toString()).toBe("1000000");
    expect(parseCLPInput("-$1.000.000").toString()).toBe("-1000000");
    expect(parseCLPInput("$-1.000.000").toString()).toBe("-1000000");
    expect(parseCLPInput("-$1.250,75").toString()).toBe("-1250.75");
    expect(parseCLPInput("1.000.000,50").toString()).toBe("1000000.5");
    expect(parseCLPInput("-250.000").toString()).toBe("-250000");
    expect(parseCLPInput("1000").toString()).toBe("1000");
  });

  it("rechaza formatos monetarios ambiguos o incorrectos en parseCLPInput", () => {
    expect(() => parseCLPInput("1.00")).toThrow();
    expect(() => parseCLPInput("12.34.567")).toThrow();
    expect(() => parseCLPInput("1,000.50")).toThrow();
    expect(() => parseCLPInput("--$1.000")).toThrow();
    expect(() => parseCLPInput("$$1.000")).toThrow();
    expect(() => parseCLPInput("")).toThrow();
  });

  it("valida RoundingPolicy y rechaza valores inválidos o fuera de rango", () => {
    expect(() => assertValidRoundingPolicy({ decimals: 0, mode: "HALF_UP" })).not.toThrow();
    expect(() => assertValidRoundingPolicy({ decimals: 8, mode: "DOWN" })).not.toThrow();
    expect(() => assertValidRoundingPolicy({ decimals: -1, mode: "HALF_UP" })).toThrow();
    expect(() => assertValidRoundingPolicy({ decimals: 9, mode: "HALF_UP" })).toThrow();
    expect(() => assertValidRoundingPolicy({ decimals: 1.5, mode: "HALF_UP" })).toThrow();
    expect(() =>
      assertValidRoundingPolicy({ decimals: 0, mode: "INVALID" as RoundingModeKey }),
    ).toThrow();
  });

  it("aplica distintas políticas de redondeo sin asumir una sola regla global", () => {
    expect(roundWithPolicy("100.5", { decimals: 0, mode: "HALF_UP" }).toString()).toBe("101");
    expect(roundWithPolicy("100.5", { decimals: 0, mode: "HALF_EVEN" }).toString()).toBe("100");
    expect(roundWithPolicy("101.5", { decimals: 0, mode: "HALF_EVEN" }).toString()).toBe("102");
    expect(roundWithPolicy("100.9", { decimals: 0, mode: "DOWN" }).toString()).toBe("100");
    expect(roundWithPolicy("100.1", { decimals: 0, mode: "UP" }).toString()).toBe("101");
  });

  it("formatea montos negativos, grandes y decimales en CLP", () => {
    expect(formatCLP("1000000")).toBe("$1.000.000");
    expect(formatCLP("999999999999")).toBe("$999.999.999.999");
    expect(formatCLP("-250000")).toBe("-$250.000");
    expect(formatCLP("1000000.5", { decimals: 0, mode: "HALF_UP" })).toBe("$1.000.001");
    expect(formatCLP("1000.25", { decimals: 2, mode: "HALF_UP" })).toBe("$1.000,25");
    expect(formatCLP(new Decimal("0"))).toBe("$0");
  });

  it("calcula porcentajes exactos (ej. IVA 19%) sin redondear implícitamente", () => {
    expect(applyPercentage("100000", "19").toString()).toBe("19000");
    expect(applyPercentage("105", "19").toString()).toBe("19.95");
    expect(applyPercentage("0.1", "10").toString()).toBe("0.01");
  });
});

describe("Formateo de fechas chilenas (formatDateCL)", () => {
  it("formatea fechas simples YYYY-MM-DD sin cambiar de día por zona horaria", () => {
    expect(formatDateCL("2026-04-15")).toBe("15/04/2026");
    expect(formatDateCL("2026-01-01")).toBe("01/01/2026");
    expect(formatDateCL("2026-12-31")).toBe("31/12/2026");
  });

  it("acepta años de cuatro dígitos entre 0000 y 0099 sin sumar 1900", () => {
    expect(formatDateCL("0000-02-29")).toBe("29/02/0000"); // Año 0 es bisiesto en calendario proléptico
    expect(formatDateCL("0050-06-15")).toBe("15/06/0050");
    expect(formatDateCL("0099-12-31")).toBe("31/12/0099");
    expect(() => formatDateCL("0050-02-29")).toThrow(); // Año 50 no es bisiesto
    expect(() => formatDateCL("0099-02-30")).toThrow();
  });

  it("formatea timestamps UTC con Z en zona horaria America/Santiago", () => {
    expect(formatDateCL("2026-04-15T15:00:00Z")).toBe("15/04/2026");
  });

  it("formatea timestamps con offset explícito en zona horaria America/Santiago", () => {
    expect(formatDateCL("2026-04-15T22:00:00-04:00")).toBe("15/04/2026");
    expect(formatDateCL("2026-04-16T02:00:00+00:00")).toBe("15/04/2026");
    expect(formatDateCL("2026-04-16T05:00:00+00:00")).toBe("16/04/2026");
  });

  it("rechaza timestamps sin zona horaria explícita", () => {
    expect(() => formatDateCL("2026-04-15T15:00:00")).toThrow();
    expect(() => formatDateCL("2026-04-15T15:00")).toThrow();
    expect(() => formatDateCL("2026-04-15 15:00:00")).toThrow();
  });

  it("respeta el cambio de día en Santiago para timestamps UTC cercanos a medianoche", () => {
    // 2026-04-16T02:00:00Z corresponde al 15/04/2026 a las 22:00 en Santiago (UTC-4)
    expect(formatDateCL("2026-04-16T02:00:00Z")).toBe("15/04/2026");
    // 2026-04-16T05:00:00Z corresponde al 16/04/2026 a las 01:00 en Santiago (UTC-4)
    expect(formatDateCL("2026-04-16T05:00:00Z")).toBe("16/04/2026");
  });

  it("rechaza fechas inválidas", () => {
    expect(() => formatDateCL("2026-02-30")).toThrow();
    expect(() => formatDateCL("fecha-invalida")).toThrow();
    expect(() => formatDateCL(new Date("invalid"))).toThrow();
  });

  it("rechaza timestamps ISO-8601 con componentes fuera de rango o inexistentes", () => {
    // Días inexistentes (evitar normalización de Date)
    expect(() => formatDateCL("2026-02-30T12:00:00Z")).toThrow();
    expect(() => formatDateCL("2026-04-31T10:00:00-04:00")).toThrow();
    // Meses fuera de rango
    expect(() => formatDateCL("2026-13-01T12:00:00Z")).toThrow();
    expect(() => formatDateCL("2026-00-10T12:00:00Z")).toThrow();
    // Horas, minutos o segundos inválidos
    expect(() => formatDateCL("2026-04-15T24:00:00Z")).toThrow();
    expect(() => formatDateCL("2026-04-15T12:60:00Z")).toThrow();
    expect(() => formatDateCL("2026-04-15T12:00:60Z")).toThrow();
    // Offsets horarios inválidos
    expect(() => formatDateCL("2026-04-15T12:00:00+24:00")).toThrow();
    expect(() => formatDateCL("2026-04-15T12:00:00-04:60")).toThrow();
  });
});
