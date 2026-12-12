import { ITDatePicker, ITI18nProvider } from '@axzydev/axzy_ui_system';
import type { ITDatePickerProps } from '@axzydev/axzy_ui_system';
import { useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { NormalizeLanguage } from '../i18n/Config';
import { ParseLocalDate, ToIsoDate } from '../utils/LocalDate';

export interface DateInputProps {
  Name: string;
  // Fecha en formato YYYY-MM-DD (el mismo que usa la API) o cadena vacía
  Value: string;
  OnChange: (Value: string) => void;
  Label?: string;
  IsDisabled?: boolean;
}

// Misma máscara que ITDatePicker: DD/MM/YYYY
function IsCompleteDate(Digits: string): boolean {
  if (Digits.length !== 8) {
    return false;
  }

  const Day = Number(Digits.slice(0, 2));
  const Month = Number(Digits.slice(2, 4));
  const Year = Number(Digits.slice(4));
  const Parsed = new Date(Year, Month - 1, Day);
  return Parsed.getFullYear() === Year && Parsed.getMonth() === Month - 1 && Parsed.getDate() === Day;
}

// Selector de fecha único de la app: ITDatePicker de AXZY UI con cadenas YYYY-MM-DD.
// Cubre dos fallas de la librería (siguen en 1.8.21):
// 1. Al salir con el campo vacío o incompleto escribe la fecha de hoy, y al borrar no avisa.
// 2. En inglés muestra MM/DD/YYYY, pero lo que se escribe lo interpreta como DD/MM/YYYY.
export function DateInput({ Name, Value, OnChange, Label, IsDisabled = false }: DateInputProps) {
  const Translation = useTranslation();
  const IsEnglish = NormalizeLanguage(Translation.i18n.language) === 'en';

  // Última fecha completa. Va aparte de Value porque, mientras se corrige a medias, Value ya es ''
  // y pasarle eso a ITDatePicker borraría el texto que se está escribiendo.
  const [PickerValue, SetPickerValue] = useState(Value);
  const [IsIncomplete, SetIsIncomplete] = useState(false);
  const [ShowError, SetShowError] = useState(false);
  const LastValue = useRef(Value);

  // El valor cambió desde fuera (carga del registro, botón Limpiar)
  useEffect(() => {
    if (Value !== LastValue.current) {
      LastValue.current = Value;
      SetPickerValue(Value);
      SetIsIncomplete(false);
      SetShowError(false);
    }
  }, [Value]);

  // Referencia estable: ITDatePicker reescribe el texto cada vez que recibe otro Date
  const PickerDate = useMemo(() => ParseLocalDate(PickerValue) ?? undefined, [PickerValue]);

  const Emit = (NextValue: string) => {
    if (NextValue !== LastValue.current) {
      LastValue.current = NextValue;
      OnChange(NextValue);
    }
  };

  const HandlePick: ITDatePickerProps['onChange'] = (Event) => {
    const Picked = Event.target.value;
    if (!(Picked instanceof Date)) {
      return;
    }

    const NextValue = ToIsoDate(Picked);
    SetPickerValue(NextValue);
    SetIsIncomplete(false);
    SetShowError(false);
    Emit(NextValue);
  };

  // ITDatePicker solo avisa de fechas completas: aquí se detecta el texto vacío o a medias
  const HandleTextCapture = (Event: React.FormEvent<HTMLDivElement>) => {
    const Target = Event.target;
    if (!(Target instanceof HTMLInputElement) || Target.name !== Name) {
      return;
    }

    const Digits = Target.value.replace(/\D/g, '').slice(0, 8);
    if (IsCompleteDate(Digits)) {
      return;
    }

    if (Digits.length === 0) {
      SetPickerValue('');
      SetShowError(false);
    }
    SetIsIncomplete(Digits.length > 0);
    Emit('');
  };

  // Sin esto, el blur de ITDatePicker reemplaza lo vacío o incompleto por la fecha de hoy
  const HandleBlurCapture = (Event: React.FocusEvent<HTMLDivElement>) => {
    const Target = Event.target;
    if (Target instanceof HTMLInputElement && Target.name === Name) {
      Event.stopPropagation();
      SetShowError(IsIncomplete);
    }
  };

  return (
    // en-GB: textos en inglés con DD/MM/YYYY, el único orden que ITDatePicker sabe leer
    <ITI18nProvider locale={IsEnglish ? 'en-GB' : 'es'} fallbackLocale={IsEnglish ? 'en' : 'es'}>
      <div
        className="USystemDateInput"
        onChangeCapture={HandleTextCapture}
        onBlurCapture={HandleBlurCapture}
      >
        <ITDatePicker
          name={Name}
          label={Label}
          value={PickerDate}
          onChange={HandlePick}
          disabled={IsDisabled}
          touched={ShowError}
        />
      </div>
    </ITI18nProvider>
  );
}
