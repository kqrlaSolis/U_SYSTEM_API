import { CrudFormPage } from '../../../shared/crud';
import { ClassGroupConfig } from '../model/ClassGroupConfig';
import { ScheduleEditor } from './ScheduleEditor';

const FieldEditors = { Schedules: ScheduleEditor };

// Alta y edición de grupos con sus horarios.
export function ClassGroupFormPage() {
  return <CrudFormPage Config={ClassGroupConfig} FieldEditors={FieldEditors} />;
}
