import Decimal from "decimal.js";

/**
 * Configuración base de precisión para cálculos intermedios con Decimal.js.
 * No fija una regla tributaria única: cada operación contable o tributaria
 * debe indicar explícitamente su política de redondeo y conservarla junto con
 * la versión normativa aplicada (`tax_configuration_id` / `version_id`) cuando corresponda.
 */
Decimal.set({
  precision: 28,
});

export type MoneyInput = Decimal | string;

/**
 * Modos de redondeo soportados para políticas contables y tributarias versionadas.
 * - HALF_UP: Redondeo comercial estándar (0.5 hacia arriba en valor absoluto).
 * - HALF_EVEN: Redondeo bancario (empates hacia el par más cercano).
 * - DOWN: Truncamiento hacia cero.
 * - UP: Redondeo hacia arriba (lejos de cero).
 */
export type RoundingModeKey = "HALF_UP" | "HALF_EVEN" | "DOWN" | "UP";

/** Límites permitidos para cantidad de decimales en RoundingPolicy. */
export const MIN_ROUNDING_DECIMALS = 0;
export const MAX_ROUNDING_DECIMALS = 8;

export interface RoundingPolicy {
  /** Cantidad entera de decimales del resultado (entre 0 y 8). */
  decimals: number;
  /** Modo de redondeo aplicable según vigencia normativa o política interna. */
  mode: RoundingModeKey;
  /** Identificador opcional de la regla o versión normativa aplicada (trazabilidad). */
  ruleVersionId?: string;
}

const DECIMAL_ROUNDING_MAP: Record<RoundingModeKey, Decimal.Rounding> = {
  HALF_UP: Decimal.ROUND_HALF_UP,
  HALF_EVEN: Decimal.ROUND_HALF_EVEN,
  DOWN: Decimal.ROUND_DOWN,
  UP: Decimal.ROUND_UP,
};

/**
 * Política de presentación estándar para pesos chilenos enteros (CLP).
 * NOTA: Las operaciones contables y tributarias (IVA, líneas de DTE, F29, DDJJ y F22)
 * deben obtener su `RoundingPolicy` desde `tax_configurations` según año y vigencia,
 * y conservar la política y versión normativa aplicada en el registro histórico.
 */
export const DEFAULT_CLP_DISPLAY_POLICY: RoundingPolicy = {
  decimals: 0,
  mode: "HALF_UP",
};

/**
 * Valida estrictamente una RoundingPolicy para evitar decimales negativos,
 * valores no enteros, fuera de rango o modos de redondeo no soportados.
 */
export function assertValidRoundingPolicy(policy: RoundingPolicy): void {
  if (!policy || typeof policy !== "object") {
    throw new Error("La política de redondeo debe ser un objeto válido.");
  }

  if (
    typeof policy.decimals !== "number" ||
    !Number.isInteger(policy.decimals) ||
    policy.decimals < MIN_ROUNDING_DECIMALS ||
    policy.decimals > MAX_ROUNDING_DECIMALS
  ) {
    throw new Error(
      `Cantidad de decimales inválida: ${String(policy.decimals)}. Debe ser un entero entre ${MIN_ROUNDING_DECIMALS} y ${MAX_ROUNDING_DECIMALS}.`,
    );
  }

  if (
    typeof policy.mode !== "string" ||
    !Object.prototype.hasOwnProperty.call(DECIMAL_ROUNDING_MAP, policy.mode)
  ) {
    throw new Error(
      `Modo de redondeo inválido: "${String(policy.mode)}". Modos permitidos: HALF_UP, HALF_EVEN, DOWN, UP.`,
    );
  }
}

/**
 * Limpia un RUT dejando solo números y la letra K en mayúscula.
 * No valida estructura, longitud ni agrupación de puntos; use `isValidRut` para validar.
 */
export function cleanRut(rut: string): string {
  return rut.replace(/[.\\-\s]/g, "").toUpperCase();
}

/**
 * Calcula el dígito verificador chileno usando algoritmo Módulo 11.
 */
export function calculateRutDv(body: string): string {
  if (!/^\d+$/.test(body)) return "";

  let sum = 0;
  let multiplier = 2;

  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  if (remainder === 11) return "0";
  if (remainder === 10) return "K";
  return String(remainder);
}

/** Límites de longitud del cuerpo numérico de un RUT chileno (sin DV). */
export const MIN_RUT_BODY_LENGTH = 1;
export const MAX_RUT_BODY_LENGTH = 9;

/**
 * Valida estrictamente un RUT chileno en todos los formatos admitidos.
 *
 * Formatos permitidos:
 * - Con puntos y guion: "12.345.678-9" (puntos estrictamente agrupados de tres en tres).
 * - Sin puntos y con guion: "12345678-9".
 * - Compacto sin puntos ni guion: "123456789".
 *
 * Límites de longitud aplicados sobre el RUT limpio (cuerpo + DV):
 * - Mínimo 2 caracteres (1 dígito de cuerpo + 1 DV, ej. "1-9").
 * - Máximo 10 caracteres (9 dígitos de cuerpo + 1 DV).
 *
 * Rechaza:
 * - Puntos mal agrupados (ej. "12.34.567-8", "1.23.456-7", ".123.456-7").
 * - Puntos sin guion (ej. "12.345.6789").
 * - Cuerpos vacíos, solo ceros, doble guion, caracteres extra o fuera de límites.
 */
export function isValidRut(rut: string): boolean {
  if (typeof rut !== "string") return false;

  const trimmed = rut.trim();
  if (!trimmed) return false;

  const withDotsAndDash = /^\d{1,3}(?:\.\d{3})+-[\dkK]$/;
  const withoutDotsWithDash = /^\d+-[\dkK]$/;
  const compact = /^\d+[\dkK]$/;

  if (
    !withDotsAndDash.test(trimmed) &&
    !withoutDotsWithDash.test(trimmed) &&
    !compact.test(trimmed)
  ) {
    return false;
  }

  const cleaned = cleanRut(trimmed);
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  if (body.length < MIN_RUT_BODY_LENGTH || body.length > MAX_RUT_BODY_LENGTH) {
    return false;
  }

  if (!/^\d+$/.test(body)) return false;
  if (/^0+$/.test(body)) return false;

  return calculateRutDv(body) === dv;
}

/**
 * Formatea un RUT como "12.345.678-9".
 * Esta función es solo de presentación y no reemplaza a `isValidRut`.
 */
export function formatRut(rut: string): string {
  const cleaned = cleanRut(rut);
  if (cleaned.length < 2) return cleaned;

  const body = cleaned.slice(0, -1).replace(/^0+/, "") || "0";
  const dv = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${formattedBody}-${dv}`;
}

/**
 * Convierte un valor monetario INTERNO (string decimal canónico o Decimal) a Decimal.
 *
 * Regla de formato interno:
 * - SIN separadores de miles.
 * - Punto (".") exclusivamente como separador decimal (ej. "1000", "1000.50", "-2500.75").
 * - Valores ambiguos como "1.000" representan uno con tres ceros decimales (1), NO mil.
 *   Para entradas de formularios chilenos con puntos de miles, use `parseCLPInput`.
 */
export function toDecimal(value: MoneyInput): Decimal {
  if (value instanceof Decimal) {
    if (!value.isFinite()) {
      throw new Error("El valor monetario debe ser finito.");
    }
    return value;
  }

  if (typeof value !== "string") {
    throw new Error("Los valores monetarios internos deben ser string o Decimal.");
  }

  const normalized = value.trim();
  if (!normalized || !/^-?\d+(?:\.\d+)?$/.test(normalized)) {
    throw new Error(
      `Valor monetario interno inválido: "${value}". Use formato canónico sin separadores de miles (ej. "1000.50").`,
    );
  }

  const dec = new Decimal(normalized);
  if (!dec.isFinite()) {
    throw new Error("El valor monetario debe ser finito.");
  }
  return dec;
}

/**
 * Convierte una entrada de formulario en formato chileno (es-CL) a Decimal canónico.
 *
 * Formatos admitidos:
 * - Entero simple o con puntos de miles agrupados de 3 en 3: "1000", "1.000.000".
 * - Con símbolo monetario `$` al inicio: "$1.000.000", "$ 1.000.000".
 * - Negativos con signo antes o después de `$`: "-$1.000.000", "$-1.000.000", "-250.000".
 * - Con decimales usando coma (`,`): "1.000.000,50", "-$1.250,75".
 *
 * Formatos rechazados expresamente:
 * - Punto decimal estilo inglés o agrupación ambigua/incorrecta ("1.00", "12.34.567", "1,000.50").
 * - Doble signo, múltiples símbolos `$`, texto vacío o caracteres no numéricos.
 */
export function parseCLPInput(rawInput: string): Decimal {
  if (typeof rawInput !== "string") {
    throw new Error("La entrada monetaria debe ser texto.");
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("El monto no puede estar vacío.");
  }

  // Permite signo negativo antes o después del símbolo "$" (ej. "-$1.000", "$-1.000", "-1.000", "$1.000")
  const signAndCurrencyMatch = trimmed.match(/^(?:(-\s*\$\s*)|(\$\s*-\s*)|(-\s*)|(\$\s*))?(.*)$/);
  if (!signAndCurrencyMatch) {
    throw new Error(`Formato monetario chileno inválido: "${rawInput}".`);
  }

  const [, negDollar, dollarNeg, negOnly, , numberPart = ""] = signAndCurrencyMatch;
  const isNegative = Boolean(negDollar || dollarNeg || negOnly);
  const cleanedNumber = numberPart.trim();

  // Debe contener únicamente dígitos (agrupados de 3 en 3 si llevan puntos) y opcional coma decimal
  const clNumberPattern = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/;
  if (!clNumberPattern.test(cleanedNumber)) {
    throw new Error(
      `Formato monetario chileno inválido: "${rawInput}". Use puntos de miles opcionales y coma decimal (ej. "$1.000.000,50" o "-$250.000").`,
    );
  }

  const canonicalUnsigned = cleanedNumber.replace(/\./g, "").replace(",", ".");
  const canonical = isNegative ? `-${canonicalUnsigned}` : canonicalUnsigned;
  return toDecimal(canonical);
}

/**
 * Aplica una política de redondeo explícita y validada a un valor monetario.
 * Las operaciones contables/tributarias deben persistir la política (`mode`, `decimals` y `ruleVersionId`)
 * junto con el movimiento o cálculo cuando corresponda.
 */
export function roundWithPolicy(
  amount: MoneyInput,
  policy: RoundingPolicy = DEFAULT_CLP_DISPLAY_POLICY,
): Decimal {
  assertValidRoundingPolicy(policy);
  const mode = DECIMAL_ROUNDING_MAP[policy.mode];
  return toDecimal(amount).toDecimalPlaces(policy.decimals, mode);
}

/**
 * Formatea un monto decimal a pesos chilenos (CLP): "$1.000.000" o "-$1.000.000".
 * No utiliza `number` ni aritmética de punto flotante (IEEE 754).
 */
export function formatCLP(
  amount: MoneyInput,
  policy: RoundingPolicy = DEFAULT_CLP_DISPLAY_POLICY,
): string {
  const rounded = roundWithPolicy(amount, policy);
  const isNegative = rounded.isNegative();
  const fixed = rounded.abs().toFixed(policy.decimals);
  const [intPart = "0", decPart] = fixed.split(".");
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const formattedNumber = decPart ? `${groupedInt},${decPart}` : groupedInt;
  return isNegative ? `-$${formattedNumber}` : `$${formattedNumber}`;
}

/**
 * Calcula un porcentaje exacto sin redondear automáticamente el resultado.
 * El redondeo posterior debe aplicarse con `roundWithPolicy` según la regla vigente.
 * Ej: applyPercentage("100000", "19") => Decimal("19000")
 */
export function applyPercentage(amount: MoneyInput, ratePercent: MoneyInput): Decimal {
  const base = toDecimal(amount);
  const rate = toDecimal(ratePercent);
  return base.mul(rate).div(100);
}

/**
 * Valida que una fecha calendario (año, mes, día) exista realmente sin
 * permitir la normalización automática de JavaScript (ej. 2026-02-30 -> 2026-03-02).
 *
 * Utiliza `setUTCFullYear` para evitar el comportamiento heredado de `Date.UTC`
 * que suma 1900 a los años comprendidos entre 0 y 99.
 */
function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const check = new Date(0);
  check.setUTCFullYear(year, month - 1, day);
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() + 1 === month &&
    check.getUTCDate() === day
  );
}

/**
 * Formatea una fecha a DD/MM/AAAA.
 *
 * Reglas:
 * - Si recibe un string de fecha calendario sin hora ("YYYY-MM-DD"), NO aplica
 *   conversión de zona horaria para evitar que cambie de día.
 * - Si recibe un timestamp en formato string, exige una zona horaria explícita
 *   ("Z" o un offset válido como "-04:00" o "+00:00") y valida estrictamente
 *   año, mes, día, hora (00-23), minutos (00-59), segundos (00-59) y offset
 *   (00-23:00-59) antes de construir el objeto Date.
 * - Los timestamps válidos (string con zona horaria o instancia Date) se convierten
 *   y formatean en la zona horaria "America/Santiago".
 */
export function formatDateCL(date: Date | string): string {
  if (typeof date === "string") {
    const trimmed = date.trim();
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

    if (dateOnlyMatch) {
      const [, yearStr, monthStr, dayStr] = dateOnlyMatch;
      const year = Number(yearStr);
      const month = Number(monthStr);
      const day = Number(dayStr);

      if (!isValidCalendarDate(year, month, day)) {
        throw new Error(`Fecha inválida: "${date}".`);
      }

      return `${dayStr}/${monthStr}/${yearStr}`;
    }

    // Captura y valida componentes de timestamp ISO-8601 con zona horaria explícita
    const timestampMatch =
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|z|([+-])(\d{2}):(\d{2}))$/.exec(
        trimmed,
      );
    if (!timestampMatch) {
      throw new Error(
        `Timestamp inválido o sin zona horaria explícita: "${date}". Use "YYYY-MM-DD" o un timestamp ISO con "Z" o offset (ej. "-04:00", "+00:00").`,
      );
    }

    const [
      ,
      yearStr,
      monthStr,
      dayStr,
      hourStr,
      minuteStr,
      secondStr,
      ,
      offsetSign,
      offsetHourStr,
      offsetMinuteStr,
    ] = timestampMatch;

    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const hour = Number(hourStr);
    const minute = Number(minuteStr);
    const second = secondStr !== undefined ? Number(secondStr) : 0;

    if (!isValidCalendarDate(year, month, day)) {
      throw new Error(`Fecha de timestamp inválida: "${date}".`);
    }

    if (hour > 23 || minute > 59 || second > 59) {
      throw new Error(`Hora de timestamp inválida: "${date}".`);
    }

    if (offsetSign !== undefined) {
      const offsetHour = Number(offsetHourStr);
      const offsetMinute = Number(offsetMinuteStr);
      if (offsetHour > 23 || offsetMinute > 59) {
        throw new Error(`Offset de zona horaria inválido: "${date}".`);
      }
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Fecha inválida: "${date}".`);
    }

    return new Intl.DateTimeFormat("es-CL", {
      timeZone: "America/Santiago",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(parsed);
  }

  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("es-CL", {
      timeZone: "America/Santiago",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  }

  throw new Error("Fecha inválida.");
}
