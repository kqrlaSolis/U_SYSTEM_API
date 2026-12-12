import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import I18next from '../i18n/Config';
import { DateInput } from './DateInput';

function Harness({ Initial = '' }: { Initial?: string }) {
  const [Value, SetValue] = useState(Initial);
  return (
    <>
      <DateInput Name="StartDate" Label="Inicio" Value={Value} OnChange={SetValue} />
      <output>{Value}</output>
      <button type="button" onClick={() => SetValue('2030-05-20')}>
        Externo
      </button>
    </>
  );
}

const GetInput = () => screen.getByLabelText<HTMLInputElement>('Inicio');
const GetValue = () => screen.getByRole('status').textContent;
const Type = (Text: string) => fireEvent.change(GetInput(), { target: { value: Text } });

describe('DateInput', () => {
  afterEach(async () => {
    await act(async () => {
      await I18next.changeLanguage('es');
    });
  });

  it('muestra DD/MM/YYYY y entrega YYYY-MM-DD al escribir', () => {
    render(<Harness Initial="2026-09-01" />);
    expect(GetInput().value).toBe('01/09/2026');

    Type('31012006');
    expect(GetValue()).toBe('2006-01-31');
    expect(GetInput().value).toBe('31/01/2006');
  });

  it('entrega el día elegido en el calendario', () => {
    render(<Harness Initial="2026-09-01" />);

    fireEvent.click(GetInput());
    fireEvent.blur(GetInput());
    fireEvent.click(screen.getByText('15'));

    expect(GetValue()).toBe('2026-09-15');
    expect(GetInput().value).toBe('15/09/2026');
  });

  it('no inventa la fecha de hoy al salir del campo vacío', () => {
    render(<Harness />);

    fireEvent.focus(GetInput());
    fireEvent.blur(GetInput());

    expect(GetValue()).toBe('');
    expect(GetInput().value).toBe('');
    expect(screen.queryByText('Fecha inválida')).toBeNull();
  });

  it('borrar el texto también borra el valor', () => {
    render(<Harness Initial="2026-09-01" />);

    Type('');
    fireEvent.blur(GetInput());

    expect(GetValue()).toBe('');
    expect(GetInput().value).toBe('');
  });

  it('una fecha a medias o imposible no conserva la anterior y se marca al salir', () => {
    render(<Harness Initial="2026-09-01" />);

    Type('01/09/202');
    expect(GetValue()).toBe('');
    expect(GetInput().value).toBe('01/09/202');

    Type('31022026');
    fireEvent.blur(GetInput());
    expect(GetValue()).toBe('');
    expect(screen.queryByText('Fecha inválida')).not.toBeNull();

    Type('28022026');
    expect(GetValue()).toBe('2026-02-28');
    expect(screen.queryByText('Fecha inválida')).toBeNull();
  });

  it('refleja un cambio hecho desde fuera', () => {
    render(<Harness Initial="2026-09-01" />);

    fireEvent.click(screen.getByText('Externo'));
    expect(GetInput().value).toBe('20/05/2030');
  });

  it('en inglés muestra la fecha en el mismo orden en que la lee', async () => {
    await act(async () => {
      await I18next.changeLanguage('en');
    });
    render(<Harness />);

    Type('05032024');
    expect(GetValue()).toBe('2024-03-05');
    expect(GetInput().value).toBe('05/03/2024');
  });
});
