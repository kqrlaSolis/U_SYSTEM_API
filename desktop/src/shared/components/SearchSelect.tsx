import { ITSearchSelect } from '@axzydev/axzy_ui_system';
import { useMemo, useRef, useState } from 'react';
import type React from 'react';

export interface SearchSelectOption {
  value: string;
  label: string;
  // Texto adicional por el que también se puede buscar (no se muestra)
  search?: string;
}

export interface SearchSelectProps {
  Name: string;
  Options: SearchSelectOption[];
  Value: string;
  OnChange: (Value: string) => void;
  Placeholder?: string;
  IsDisabled?: boolean;
}

// Tope de resultados visibles: con miles de alumnos, dibujar toda la lista traba la pantalla
const MaxVisibleOptions = 50;

// "García" se encuentra escribiendo "garcia"
function NormalizeText(Text: string): string {
  return Text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

// Select con buscador sobre ITSearchSelect. El filtro propio de la librería distingue acentos y exige
// el texto corrido; aquí cada palabra se busca por separado, en cualquier orden.
export function SearchSelect({
  Name,
  Options,
  Value,
  OnChange,
  Placeholder,
  IsDisabled = false,
}: SearchSelectProps) {
  const [Query, SetQuery] = useState('');
  const IsFocused = useRef(false);

  const IndexedOptions = useMemo(
    () =>
      Options.map((Option) => ({
        Option,
        Text: NormalizeText(`${Option.label} ${Option.search ?? ''}`),
      })),
    [Options],
  );

  const VisibleOptions = useMemo(() => {
    const Words = NormalizeText(Query).split(/\s+/).filter((Word) => Word.length > 0);
    const Matches = IndexedOptions.filter((Item) => Words.every((Word) => Item.Text.includes(Word)))
      .slice(0, MaxVisibleOptions)
      .map((Item) => Item.Option);

    // ITSearchSelect toma de esta lista el texto de la opción elegida: si no está, el campo se ve vacío
    const Selected = Options.find((Option) => Option.value === Value);
    return Selected === undefined || Matches.includes(Selected) ? Matches : [Selected, ...Matches];
  }, [IndexedOptions, Options, Query, Value]);

  return (
    <div
      onFocusCapture={() => {
        IsFocused.current = true;
      }}
      onKeyDownCapture={(Event: React.KeyboardEvent) => {
        // Enter al buscar no debe enviar el formulario
        if (Event.key === 'Enter') {
          Event.preventDefault();
        }
      }}
    >
      <ITSearchSelect
        name={Name}
        options={VisibleOptions}
        value={Value}
        placeholder={Placeholder}
        onSearch={(NextQuery) => {
          // La librería avisa con retraso: se ignora si ya se salió del campo
          if (IsFocused.current) {
            SetQuery(NextQuery);
          }
        }}
        onChange={(NextValue) => {
          SetQuery('');
          OnChange(String(NextValue));
        }}
        onBlur={() => {
          IsFocused.current = false;
          SetQuery('');
        }}
        disabled={IsDisabled}
      />
    </div>
  );
}
