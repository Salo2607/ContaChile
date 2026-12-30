export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        backgroundColor: "#f8fafc",
        color: "#0f172a",
      }}
    >
      <section
        style={{
          maxWidth: "42rem",
          width: "100%",
          backgroundColor: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "0.75rem",
          padding: "2.5rem",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
        }}
      >
        <p
          style={{
            margin: "0 0 0.5rem 0",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "#1e3a8a",
            letterSpacing: "0.025em",
            textTransform: "uppercase",
          }}
        >
          Plataforma en preparación
        </p>
        <h1
          style={{
            margin: "0 0 1rem 0",
            fontSize: "2rem",
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          ContaChile
        </h1>
        <p
          style={{
            margin: "0 0 1.5rem 0",
            fontSize: "1rem",
            lineHeight: 1.6,
            color: "#334155",
          }}
        >
          Sistema de contabilidad profesional y gestión tributaria chilena,
          diseñado con arquitectura multiorganización para empresas y
          organizaciones sin fines de lucro.
        </p>
        <div
          style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "1rem",
            fontSize: "0.875rem",
            color: "#64748b",
          }}
        >
          Base inicial de la Etapa 2 — Pendiente de configuración de
          autenticación, base de datos y módulos contables.
        </div>
      </section>
    </main>
  );
}
