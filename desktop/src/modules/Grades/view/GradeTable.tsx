import { ITSelect } from '@axzydev/axzy_ui_system';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { Grade } from '../model/Grade';
import {
  GradeStatuses,
  IsChanged,
  ParseScore,
  ScoreFields,
  type GradeDraft,
  type ScoreField,
} from '../model/GradeDraft';

export interface GradeTableProps {
  Rows: Grade[];
  IsReadOnly: boolean;
  DraftOf: (Row: Grade) => GradeDraft;
  OnScore: (Row: Grade, Field: ScoreField, Text: string) => void;
  OnStatus: (Row: Grade, Status: string) => void;
  OnPaste: (RowIndex: number, Field: ScoreField, Text: string) => void;
}

const HeaderKeys: Record<ScoreField, string> = {
  Partial1: 'Partial1',
  Partial2: 'Partial2',
  Partial3: 'Partial3',
  Ordinary: 'Ordinary',
  FinalScore: 'Final',
};

// Mientras se teclea solo se aceptan números con un separador decimal
const TypingPattern = /^\d{0,2}([.,]\d{0,2})?$/;

// Enter y las flechas bajan o suben por la misma columna, saltando las actas cerradas
function MoveFocus(Cell: HTMLInputElement, Step: 1 | -1): void {
  const Column = Array.from(
    Cell.closest('table')?.querySelectorAll<HTMLInputElement>(
      `input[data-field="${Cell.dataset.field ?? ''}"]:not(:disabled)`,
    ) ?? [],
  );
  Column[Column.indexOf(Cell) + Step]?.focus();
}

// Hoja de captura: un renglón por alumno y una casilla por calificación.
export function GradeTable({ Rows, IsReadOnly, DraftOf, OnScore, OnStatus, OnPaste }: GradeTableProps) {
  const Translation = useTranslation();
  const StatusOptions = GradeStatuses.map((Status) => ({
    value: Status,
    label: Translation.t(`Grades.Statuses.${Status}`),
  }));

  return (
    <div className="USystemGradeScroll">
      <table className="USystemGradeTable">
        <thead>
          <tr>
            <th scope="col">{Translation.t('Grades.Columns.Student')}</th>
            {ScoreFields.map((Field) => (
              <th key={Field} scope="col" className="USystemGradeScoreHeader">
                {Translation.t(`Grades.Columns.${HeaderKeys[Field]}`)}
              </th>
            ))}
            <th scope="col">{Translation.t('Grades.Columns.Status')}</th>
          </tr>
        </thead>
        <tbody>
          {Rows.map((Row, RowIndex) => {
            const Draft = DraftOf(Row);
            const IsLocked = IsReadOnly || Row.IsReportClosed;

            return (
              <tr key={Row.EnrollmentId} className={IsChanged(Row, Draft) ? 'USystemGradeChanged' : undefined}>
                <th scope="row">
                  <span className="USystemGradeName">{Row.FullName}</span>
                  <span className="USystemGradeNumber">
                    {Row.StudentNumber}
                    {Row.IsReportClosed && ` · ${Translation.t('Grades.ReportClosed')}`}
                  </span>
                </th>
                {ScoreFields.map((Field) => {
                  const IsInvalid = ParseScore(Draft[Field]) === undefined;
                  return (
                    <td key={Field} className="USystemGradeScoreCell">
                      <input
                        className={`USystemGradeInput${Field === 'FinalScore' ? ' USystemGradeFinal' : ''}`}
                        data-field={Field}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="—"
                        aria-label={`${Translation.t(`Grades.Columns.${HeaderKeys[Field]}`)} · ${Row.FullName}`}
                        aria-invalid={IsInvalid}
                        title={IsInvalid ? Translation.t('Grades.ScoreRange') : undefined}
                        value={Draft[Field]}
                        disabled={IsLocked}
                        onFocus={(Event) => {
                          Event.currentTarget.select();
                        }}
                        onChange={(Event: React.ChangeEvent<HTMLInputElement>) => {
                          const Text = Event.target.value;
                          // Lo pegado con error se puede ir corrigiendo aunque siga sin ser válido
                          if (TypingPattern.test(Text) || Text.length < Draft[Field].length) {
                            OnScore(Row, Field, Text);
                          }
                        }}
                        onPaste={(Event) => {
                          Event.preventDefault();
                          OnPaste(RowIndex, Field, Event.clipboardData.getData('text'));
                        }}
                        onKeyDown={(Event) => {
                          if (Event.key === 'Enter' || Event.key === 'ArrowDown') {
                            Event.preventDefault();
                            MoveFocus(Event.currentTarget, 1);
                          } else if (Event.key === 'ArrowUp') {
                            Event.preventDefault();
                            MoveFocus(Event.currentTarget, -1);
                          }
                        }}
                      />
                    </td>
                  );
                })}
                <td className="USystemGradeStatusCell" data-status={Draft.Status}>
                  <label>
                    <span className="sr-only">{`${Translation.t('Grades.Columns.Status')} · ${Row.FullName}`}</span>
                    <ITSelect
                      name={`GradeStatus-${Row.EnrollmentId}`}
                      size="sm"
                      options={StatusOptions}
                      value={Draft.Status}
                      onChange={(Event: React.ChangeEvent<HTMLSelectElement>) => {
                        if (Event.target.value !== '') {
                          OnStatus(Row, Event.target.value);
                        }
                      }}
                      disabled={IsLocked}
                    />
                  </label>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
