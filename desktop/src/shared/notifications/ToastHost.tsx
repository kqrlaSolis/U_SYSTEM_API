import { ITToast } from '@axzydev/axzy_ui_system';
import { useCallback, useSyncExternalStore } from 'react';
import { Toast, ToastDurationMs, ToastPosition } from './Toast';

// Dibuja el aviso global con el ITToast de AXZY UI. Se monta una sola vez en Providers.
export function ToastHost() {
  const CurrentToast = useSyncExternalStore(Toast.Subscribe, Toast.GetSnapshot, Toast.GetSnapshot);
  const CurrentId = CurrentToast?.Id ?? null;

  // ITToast reinicia su temporizador si cambia la identidad de onClose: se fija por aviso
  const HandleClose = useCallback(() => {
    if (CurrentId !== null) {
      Toast.Dismiss(CurrentId);
    }
  }, [CurrentId]);

  if (CurrentToast === null) {
    return null;
  }

  return (
    <ITToast
      key={CurrentToast.Id}
      message={CurrentToast.Message}
      type={CurrentToast.Type}
      position={ToastPosition}
      duration={ToastDurationMs}
      onClose={HandleClose}
    />
  );
}
