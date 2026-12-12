import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiErrorException } from '../http/ApiErrorException';
import I18next from '../i18n/Config';
import { Toast } from '../notifications/Toast';
import type { CrudConfig, CrudRow } from './CrudTypes';

// ViewModel genérico de alta/edición: valores, validación de obligatorios y envío.
export function useCrudFormViewModel<TRow extends CrudRow, TRequest>(
  Config: CrudConfig<TRow, TRequest>,
  Id?: number,
) {
  const Navigator = useNavigate();
  const IsEditing = Id !== undefined;

  const [Values, SetValues] = useState<Record<string, string>>(Config.EmptyForm);
  const [Errors, SetErrors] = useState<Record<string, string>>({});
  const [IsLoading, SetIsLoading] = useState(IsEditing);
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const [ErrorMessage, SetErrorMessage] = useState<string | null>(null);

  const Load = useCallback(async () => {
    if (!IsEditing || Id === undefined) {
      SetValues(Config.EmptyForm);
      SetIsLoading(false);
      return;
    }

    SetIsLoading(true);
    SetErrorMessage(null);

    try {
      const Row = await Config.Load(Id);
      SetValues(Config.ToForm(Row));
    } catch (CaughtError) {
      SetErrorMessage(Toast.FromError(CaughtError));
    } finally {
      SetIsLoading(false);
    }
  }, [Config, Id, IsEditing]);

  useEffect(() => {
    void Load();
  }, [Load]);

  const SetValue = useCallback((Name: string, Value: string) => {
    SetValues((Current) => ({ ...Current, [Name]: Value }));
    if (Value.trim().length > 0) {
      SetErrors((Current) => {
        if (Current[Name] === undefined) {
          return Current;
        }
        const NextErrors = { ...Current };
        delete NextErrors[Name];
        return NextErrors;
      });
    }
  }, []);

  const Submit = useCallback(async () => {
    const ValidationErrors: Record<string, string> = {};

    for (const Field of Config.Fields) {
      const Value = (Values[Field.Name] ?? '').trim();
      if (Field.Required === true && Value.length === 0) {
        ValidationErrors[Field.Name] = I18next.t('Validation.Required');
      }
    }
    for (const [Name, MessageKey] of Object.entries(Config.Validate?.(Values) ?? {})) {
      ValidationErrors[Name] ??= I18next.t(MessageKey);
    }

    SetErrors(ValidationErrors);
    if (Object.keys(ValidationErrors).length > 0) {
      return;
    }

    SetIsSubmitting(true);

    try {
      const Request = Config.FromForm(Values);

      if (!IsEditing || Id === undefined) {
        await Config.Create(Request);
      } else {
        await Config.Update(Id, Request);
      }

      Toast.Success(I18next.t('Common.SavedSuccess'));
      Navigator(Config.Route, { replace: true });
    } catch (CaughtError) {
      if (CaughtError instanceof ApiErrorException && CaughtError.Errors.length > 0) {
        const FieldErrors: Record<string, string> = {};
        for (const ErrorItem of CaughtError.Errors) {
          const RawField = ErrorItem.Field ?? '';
          // Normaliza nombres de binding como "$.BirthDate" o "Request.BirthDate"
          const FieldName = RawField.replace(/^\$\./, '').split('.').pop() ?? RawField;
          if (FieldName.length > 0 && ErrorItem.Message) {
            FieldErrors[FieldName] = ErrorItem.Message;
          }
        }
        if (Object.keys(FieldErrors).length > 0) {
          SetErrors((Current) => ({ ...Current, ...FieldErrors }));
        }
      }
      // Solo toast: ErrorMessage reemplaza el formulario completo y se perdería lo capturado
      Toast.FromError(CaughtError);
    } finally {
      SetIsSubmitting(false);
    }
  }, [Config, Id, IsEditing, Navigator, Values]);

  return {
    IsEditing,
    Values,
    Errors,
    IsLoading,
    IsSubmitting,
    ErrorMessage,
    SetValue,
    Submit,
    Reload: Load,
  };
}
