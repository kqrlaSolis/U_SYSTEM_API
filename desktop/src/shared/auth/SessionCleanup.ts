type CleanupHandler = () => void;

const Handlers = new Set<CleanupHandler>();

// Registro de limpiezas al terminar una sesión: cada cache en memoria (catálogos, avisos…)
// se registra aquí para que el siguiente usuario no vea datos del anterior.
export const SessionCleanup = {
  Register(Handler: CleanupHandler): () => void {
    Handlers.add(Handler);
    return () => {
      Handlers.delete(Handler);
    };
  },

  Run(): void {
    for (const Handler of Handlers) {
      try {
        Handler();
      } catch {
        // Una limpieza que falla no debe impedir cerrar la sesión
      }
    }
  },
};
