import { SessionCleanup } from '../auth/SessionCleanup';
import { GetErrorMessage } from '../http/GetErrorMessage';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  Id: number;
  Message: string;
  Type: ToastType;
  CreatedAt: number;
}

type ToastListener = () => void;

// Duración y posición únicas para todos los avisos del sistema
export const ToastDurationMs = 3000;

export const ToastPosition = 'top-center';

// Ventana en la que un aviso idéntico se descarta (StrictMode monta los efectos dos veces)
const DuplicateWindowMs = 500;

let CurrentToast: ToastMessage | null = null;
let NextToastId = 1;
const Listeners = new Set<ToastListener>();

function Emit(): void {
  for (const Listener of Listeners) {
    Listener();
  }
}

function Show(Type: ToastType, Message: string): void {
  const TrimmedMessage = Message.trim();

  if (TrimmedMessage.length === 0) {
    return;
  }

  const Now = Date.now();
  const IsDuplicate =
    CurrentToast !== null &&
    CurrentToast.Type === Type &&
    CurrentToast.Message === TrimmedMessage &&
    Now - CurrentToast.CreatedAt < DuplicateWindowMs;

  if (IsDuplicate) {
    return;
  }

  // Un solo aviso a la vez: el nuevo reemplaza al anterior y reinicia su tiempo
  CurrentToast = { Id: NextToastId, Message: TrimmedMessage, Type, CreatedAt: Now };
  NextToastId += 1;
  Emit();
}

// Avisos globales (éxito, error, advertencia, información). No depende de React:
// los ViewModels lo llaman y el ToastHost montado en Providers los dibuja con ITToast.
export const Toast = {
  Success(Message: string): void {
    Show('success', Message);
  },

  Error(Message: string): void {
    Show('error', Message);
  },

  Warning(Message: string): void {
    Show('warning', Message);
  },

  Info(Message: string): void {
    Show('info', Message);
  },

  // Muestra el mensaje localizado de cualquier error capturado y lo devuelve
  FromError(CaughtError: unknown): string {
    const Message = GetErrorMessage(CaughtError);
    Show('error', Message);
    return Message;
  },

  Dismiss(Id: number): void {
    if (CurrentToast?.Id !== Id) {
      return;
    }

    CurrentToast = null;
    Emit();
  },

  Clear(): void {
    if (CurrentToast === null) {
      return;
    }

    CurrentToast = null;
    Emit();
  },

  Subscribe(Listener: ToastListener): () => void {
    Listeners.add(Listener);
    return () => {
      Listeners.delete(Listener);
    };
  },

  GetSnapshot(): ToastMessage | null {
    return CurrentToast;
  },
};

// Un aviso del usuario anterior no debe seguir en pantalla tras cerrar sesión
SessionCleanup.Register(() => {
  Toast.Clear();
});
