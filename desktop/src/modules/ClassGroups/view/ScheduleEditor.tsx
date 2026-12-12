import { ITSelect } from '@axzydev/axzy_ui_system';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton, RowActionButton, TimeInput } from '../../../shared/components';
import type { CrudFieldEditorProps } from '../../../shared/crud';
import { ReadScheduleRows, WriteScheduleRows } from '../model/ScheduleForm';
import type { ScheduleRow } from '../model/ScheduleForm';

const Days = [1, 2, 3, 4, 5, 6, 7];

// Horarios del grupo: un renglón por clase con día, inicio y fin.
export function ScheduleEditor({ Value, OnChange, IsDisabled }: CrudFieldEditorProps) {
  const Translation = useTranslation();
  const Rows = ReadScheduleRows(Value);

  const UpdateRow = (RowId: number, Changes: Partial<ScheduleRow>) => {
    OnChange(
      WriteScheduleRows(Rows.map((Row) => (Row.RowId === RowId ? { ...Row, ...Changes } : Row))),
    );
  };

  const AddRow = () => {
    const RowId = Math.max(0, ...Rows.map((Row) => Row.RowId)) + 1;
    OnChange(WriteScheduleRows([...Rows, { RowId, DayOfWeek: 0, StartTime: '', EndTime: '' }]));
  };

  return (
    <div className="USystemScheduleEditor">
      {Rows.map((Row, Index) => (
        <div key={Row.RowId} className="USystemScheduleRow">
          <ITSelect
            name={`ScheduleDay-${Row.RowId}`}
            label={Translation.t('ClassGroups.Schedule.Day')}
            placeholder={Translation.t('ClassGroups.Schedule.ChooseDay')}
            options={Days.map((Day) => ({
              value: String(Day),
              label: Translation.t(`ClassGroups.Days.${Day}`),
            }))}
            value={Row.DayOfWeek === 0 ? '' : String(Row.DayOfWeek)}
            onChange={(Event: React.ChangeEvent<HTMLSelectElement>) => {
              UpdateRow(Row.RowId, { DayOfWeek: Number(Event.target.value) });
            }}
            disabled={IsDisabled}
          />
          <TimeInput
            Name={`ScheduleStart-${Row.RowId}`}
            Label={Translation.t('ClassGroups.Schedule.Start')}
            Value={Row.StartTime}
            OnChange={(StartTime) => {
              UpdateRow(Row.RowId, { StartTime });
            }}
            IsDisabled={IsDisabled}
          />
          <TimeInput
            Name={`ScheduleEnd-${Row.RowId}`}
            Label={Translation.t('ClassGroups.Schedule.End')}
            Value={Row.EndTime}
            OnChange={(EndTime) => {
              UpdateRow(Row.RowId, { EndTime });
            }}
            IsDisabled={IsDisabled}
          />
          <RowActionButton
            Icon="Delete"
            Label={Translation.t('ClassGroups.Schedule.Remove')}
            Subject={Index + 1}
            Color="danger"
            OnClick={() => {
              OnChange(WriteScheduleRows(Rows.filter((Other) => Other.RowId !== Row.RowId)));
            }}
          />
        </div>
      ))}
      <div>
        <AppButton
          Label={Translation.t('ClassGroups.Schedule.Add')}
          Variant="outlined"
          Size="sm"
          Disabled={IsDisabled}
          OnClick={AddRow}
        />
      </div>
    </div>
  );
}
