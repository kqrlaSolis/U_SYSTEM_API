import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorException } from '../http/ApiErrorException';
import { Toast } from './Toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Toast.Clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra un solo aviso y el nuevo reemplaza al anterior', () => {
    Toast.Success('Guardado');
    vi.advanceTimersByTime(1000);
    Toast.Error('Falló');

    expect(Toast.GetSnapshot()).toMatchObject({ Type: 'error', Message: 'Falló' });
  });

  it('usa el mensaje localizado de la API', () => {
    const Message = Toast.FromError(
      new ApiErrorException('La contraseña actual no es correcta.', 'Auth.CurrentPasswordInvalid', 400),
    );

    expect(Message).toBe('La contraseña actual no es correcta.');
    expect(Toast.GetSnapshot()).toMatchObject({
      Type: 'error',
      Message: 'La contraseña actual no es correcta.',
    });
  });

  it('descarta un aviso idéntico inmediato (StrictMode) y no avisa mensajes vacíos', () => {
    const Listener = vi.fn();
    const Unsubscribe = Toast.Subscribe(Listener);

    Toast.Error('Sin conexión');
    Toast.Error('Sin conexión');
    Toast.Info('   ');

    expect(Listener).toHaveBeenCalledTimes(1);
    Unsubscribe();
  });

  it('Dismiss solo cierra el aviso vigente', () => {
    Toast.Info('Primero');
    const FirstId = Toast.GetSnapshot()?.Id ?? -1;
    Toast.Info('Segundo');

    Toast.Dismiss(FirstId);
    expect(Toast.GetSnapshot()?.Message).toBe('Segundo');

    Toast.Dismiss(Toast.GetSnapshot()?.Id ?? -1);
    expect(Toast.GetSnapshot()).toBeNull();
  });
});
