import type { ClassGroupSchedule } from './ClassGroup';

// Horario mientras se captura: día 0 y horas vacías significan "sin elegir".
export interface ScheduleRow extends ClassGroupSchedule {
  // Identifica el renglón en pantalla; no se envía a la API
  RowId: number;
}

// El formulario genérico guarda cada campo como texto: los renglones viajan como JSON.
export function ReadScheduleRows(Value: string): ScheduleRow[] {
  return Value === '' ? [] : (JSON.parse(Value) as ScheduleRow[]);
}

export function WriteScheduleRows(Rows: ScheduleRow[]): string {
  return Rows.length === 0 ? '' : JSON.stringify(Rows);
}

export function SchedulesToForm(Schedules: ClassGroupSchedule[]): string {
  return WriteScheduleRows(Schedules.map((Schedule, Index) => ({ ...Schedule, RowId: Index + 1 })));
}

export function SchedulesFromForm(Value: string): ClassGroupSchedule[] {
  return ReadScheduleRows(Value).map((Row) => ({
    DayOfWeek: Row.DayOfWeek,
    StartTime: Row.StartTime,
    EndTime: Row.EndTime,
  }));
}

// Errores por campo, como los espera CrudConfig.Validate
export function ValidateSchedules(Value: string): Record<string, string> {
  const Rows = ReadScheduleRows(Value);

  if (Rows.some((Row) => Row.DayOfWeek === 0 || Row.StartTime === '' || Row.EndTime === '')) {
    return { Schedules: 'ClassGroups.Validation.IncompleteSchedule' };
  }
  if (Rows.some((Row) => Row.StartTime >= Row.EndTime)) {
    return { Schedules: 'ClassGroups.Validation.InvalidScheduleRange' };
  }
  return {};
}
