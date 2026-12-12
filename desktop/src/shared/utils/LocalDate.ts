// Fechas de la API (AAAA-MM-DD) sin depender de la zona horaria.

// "2026-09-01" con new Date() se lee en UTC y en México se ve como el día anterior
export function ParseLocalDate(Value: string | null): Date | null {
  if (Value === null || Value.length < 10) {
    return null;
  }

  const [Year, Month, Day] = Value.slice(0, 10).split('-').map(Number);
  if (!Year || !Month || !Day) {
    return null;
  }

  return new Date(Year, Month - 1, Day);
}

// Inversa de ParseLocalDate: toISOString() cambiaría de día por la tarde en México
export function ToIsoDate(Value: Date): string {
  const Year = String(Value.getFullYear()).padStart(4, '0');
  const Month = String(Value.getMonth() + 1).padStart(2, '0');
  const Day = String(Value.getDate()).padStart(2, '0');
  return `${Year}-${Month}-${Day}`;
}
