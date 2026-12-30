# ContaChile — Seguimiento de Desarrollo

## Estado Actual
- **Etapa 1 (Arquitectura y ajustes):** Aprobada.
- **Etapa 2 (Base del proyecto, configuraciones y utilidades Chile):** **Preparada para verificación local.** No se marcará como terminada hasta que los comandos `install`, `lint`, `typecheck`, `test` y `build` se ejecuten correctamente en entorno local.

## Ajustes Arquitectónicos Incorporados
1. Separación entre contabilidad financiera (NIIF para PYMEs) y contabilidad tributaria chilena.
2. Seguridad multiorganización doble (servidor + PostgreSQL RLS con organización, membresía, rol y permisos).
3. Auditoría inmutable (`audit_logs` INSERT-only).
4. Versionado independiente de formularios, DDJJ, F22, tasas y reglas por año de vigencia.
5. Separación explícita entre preparación interna y presentación oficial ante el SII.
6. Precisión contable con `decimal.js` en TypeScript y `NUMERIC` en PostgreSQL (sin `number` / punto flotante para montos).
7. Políticas de redondeo explícitas, validadas y trazables (`RoundingPolicy` con `ruleVersionId`), de modo que cada operación contable y tributaria conserve la política y versión normativa aplicada cuando corresponda.

## Correcciones Aplicadas (Etapa 2)
- Reforzamiento de límites de longitud del RUT (`MIN_RUT_BODY_LENGTH = 1`, `MAX_RUT_BODY_LENGTH = 9`) para todos los formatos admitidos y pruebas de límites inferiores y superiores.
- Documentación y soporte explícito en `parseCLPInput` para entradas negativas con símbolo monetario (`-$1.000.000`, `$-1.000.000`), rechazando formatos ambiguos o incorrectos.
- Implementación de `assertValidRoundingPolicy` para validar decimales enteros dentro del rango `0..8` y modos de redondeo permitidos.
- Documentación explícita de trazabilidad normativa (`ruleVersionId`) en políticas de redondeo.
- Corrección de `formatDateCL` en `src/lib/utils/chile.ts` para distinguir fechas calendario (`YYYY-MM-DD`, sin conversión de zona horaria) de timestamps (formateados en `America/Santiago`), manteniendo formato `DD/MM/AAAA` y validación de fechas inexistentes.
- Incorporación de pruebas de fechas en `tests/unit/chile.test.ts` (fechas simples, timestamps UTC, cambios de día cercanos a medianoche en Santiago y fechas inválidas).
- Creación de la estructura inicial de Next.js App Router: `src/app/layout.tsx` y `src/app/page.tsx` con metadatos en español y pantalla base profesional sin autenticación ni conexiones simuladas.

## Archivos de la Etapa 2
- `package.json`
- `tsconfig.json`
- `eslint.config.mjs`
- `.env.example`
- `public/manifest.json`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/lib/utils/chile.ts`
- `tests/unit/chile.test.ts`
- `docs/PROGRESS.md`

## Pendientes de la Etapa 2
- **Assets PWA:** Crear e incorporar los archivos físicos `public/icons/icon-192x192.png` y `public/icons/icon-512x512.png` referenciados en `public/manifest.json`.
- **Verificación local:** Ejecutar `npm install`, `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` (no ejecutables desde este entorno).

## Etapas Siguientes (No Iniciadas)
- Etapa 3: Autenticación, organizaciones, roles, permisos y migración SQL núcleo + RLS.
- Etapa 4: Contabilidad general y partida doble.
- Etapa 5: Compras, ventas y tesorería.
- Etapa 6: Impuestos, IVA y F29.
- Etapa 7: Declaraciones juradas y libros de respaldo.
- Etapa 8: Formulario 22 y Operación Renta.
- Etapa 9: Adaptadores SII y motor de conciliación.
- Etapa 10: Informes, exportaciones PDF/Excel y auditoría.
- Etapa 11: PWA, pruebas E2E y producción.
