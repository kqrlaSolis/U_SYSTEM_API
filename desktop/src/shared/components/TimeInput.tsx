import { ITTimePicker } from '@axzydev/axzy_ui_system';
import { useState } from 'react';

export interface TimeInputProps {
  Name: string;
  Label?: string;
  // Hora en formato HH:mm, o vacío
  Value: string;
  OnChange: (Value: string) => void;
  IsDisabled?: boolean;
}

const TimeDigits = /^([01]\d|2[0-3])[0-5]\d$/;

// Campo de hora sobre ITTimePicker. La librería no avisa cuando el texto queda vacío o a medias y el
// formulario conservaría la hora anterior; aquí se entrega vacío para que la validación lo detecte.
export function TimeInput({ Name, Label, Value, OnChange, IsDisabled = false }: TimeInputProps) {
  // Se sigue pasando la última hora válida: si recibiera vacío, ITTimePicker borraría lo que se escribe
  const [LastValid, SetLastValid] = useState(Value);
  if (Value !== '' && Value !== LastValid) {
    SetLastValid(Value);
  }

  return (
    <div
      onChangeCapture={(Event) => {
        const Digits = (Event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4);
        if (!TimeDigits.test(Digits) && Value !== '') {
          OnChange('');
        }
      }}
    >
      <ITTimePicker
        name={Name}
        label={Label}
        value={LastValid}
        onChange={(Event: { target: { value: string } }) => {
          OnChange(Event.target.value);
        }}
        disabled={IsDisabled}
      />
    </div>
  );
}
