import { useCallback, useState } from 'react';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import { PasswordService } from '../model/PasswordService';

// ViewModel de "olvidé mi contraseña": envía el correo y muestra un mensaje genérico.
export function useForgotPasswordViewModel() {
  const [Email, SetEmail] = useState('');
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const [IsSent, SetIsSent] = useState(false);
  const [EmailError, SetEmailError] = useState<string | null>(null);

  const Submit = useCallback(async () => {
    if (Email.trim().length === 0 || !Email.includes('@')) {
      SetEmailError(I18next.t('Validation.InvalidEmail'));
      return;
    }

    SetEmailError(null);
    SetIsSubmitting(true);

    try {
      await PasswordService.ForgotPasswordAsync({ Email: Email.trim() });
      SetIsSent(true);
      Toast.Success(I18next.t('ForgotPassword.SentHint'));
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsSubmitting(false);
    }
  }, [Email]);

  return {
    Email,
    IsSubmitting,
    IsSent,
    EmailError,
    SetEmail,
    Submit,
  };
}
