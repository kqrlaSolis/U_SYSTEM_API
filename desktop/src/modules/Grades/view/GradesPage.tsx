import { ITAlert, ITCard, ITConfirmDialog, ITPage, ITStack, ITText } from '@axzydev/axzy_ui_system';
import { useTranslation } from 'react-i18next';
import { AppButton, FormField, SearchSelect } from '../../../shared/components';
import { useGradesViewModel } from '../viewmodel/useGradesViewModel';
import { GradeTable } from './GradeTable';

// Captura de calificaciones: se elige el grupo y se llena la hoja con sus alumnos.
export function GradesPage() {
  const ViewModel = useGradesViewModel();
  const Translation = useTranslation();
  const { Summary } = ViewModel;

  const Facts = [
    { Label: 'Students', Value: String(Summary.Students) },
    { Label: 'Graded', Value: `${Summary.Graded} / ${Summary.Students}` },
    { Label: 'Average', Value: Summary.Average === null ? '—' : Summary.Average.toFixed(1) },
    { Label: 'Passed', Value: String(Summary.Passed) },
    { Label: 'Failed', Value: String(Summary.Failed) },
  ];

  return (
    <ITPage
      title={Translation.t('Grades.Title')}
      description={Translation.t('Grades.Subtitle')}
      maxWidth="7xl"
    >
      <div className="USystemGrades">
        <ITStack spacing={4}>
          <FormField Label={Translation.t('Grades.ClassGroup')} HtmlFor="ClassGroupId">
            {/* Se monta de nuevo al pedir confirmación: cierra su lista, que tapaba el aviso, y conserva el grupo */}
            <SearchSelect
              key={String(ViewModel.IsConfirmingChange)}
              Name="ClassGroupId"
              Options={ViewModel.Groups}
              Value={ViewModel.ClassGroupId}
              OnChange={ViewModel.SelectClassGroup}
              Placeholder={Translation.t('Grades.SearchGroup')}
              IsDisabled={ViewModel.IsSaving}
            />
          </FormField>

          {ViewModel.HasNoGroups && (
            <ITAlert variant="warning">
              {Translation.t(ViewModel.IsTeacherLinked ? 'Grades.NoAssignedGroups' : 'Grades.NotLinked')}
            </ITAlert>
          )}

          {ViewModel.ClassGroupId === '' && !ViewModel.HasNoGroups && (
            <ITAlert variant="info">{Translation.t('Grades.ChooseGroupHint')}</ITAlert>
          )}

          {ViewModel.IsLoading && (
            <ITText as="p" muted>
              {Translation.t('Grades.Loading')}
            </ITText>
          )}

          {ViewModel.HasLoaded && ViewModel.Rows.length === 0 && (
            <ITAlert variant="info">{Translation.t('Grades.Empty')}</ITAlert>
          )}

          {ViewModel.Rows.length > 0 && (
            <>
              <dl className="USystemGradeFacts">
                {Facts.map((Fact) => (
                  <div key={Fact.Label}>
                    <dt>{Translation.t(`Grades.Summary.${Fact.Label}`)}</dt>
                    <dd>{Fact.Value}</dd>
                  </div>
                ))}
              </dl>

              {ViewModel.CanCapture && !ViewModel.CanEdit && (
                <ITAlert variant="warning">{Translation.t('Grades.GroupClosed')}</ITAlert>
              )}

              <ITCard>
                <ITStack spacing={3}>
                  {ViewModel.CanEdit && (
                    <ITText as="p" muted>
                      {Translation.t('Grades.CaptureHint')}
                    </ITText>
                  )}
                  <GradeTable
                    Rows={ViewModel.Rows}
                    IsReadOnly={!ViewModel.CanEdit || ViewModel.IsSaving}
                    DraftOf={ViewModel.DraftOf}
                    OnScore={ViewModel.SetScore}
                    OnStatus={ViewModel.SetStatus}
                    OnPaste={ViewModel.PasteScores}
                  />
                </ITStack>
              </ITCard>

              {ViewModel.CanEdit && (
                <div className="USystemGradeBar">
                  <span role="status">
                    {ViewModel.ChangedCount === 0
                      ? Translation.t('Grades.NoChanges')
                      : Translation.t('Grades.Changes', { count: ViewModel.ChangedCount })}
                  </span>
                  <div>
                    <AppButton
                      Label={Translation.t('Grades.Discard')}
                      Variant="outlined"
                      Disabled={ViewModel.ChangedCount === 0 || ViewModel.IsSaving}
                      OnClick={ViewModel.Discard}
                    />
                    <AppButton
                      Label={Translation.t('Grades.Save')}
                      Disabled={ViewModel.ChangedCount === 0}
                      IsLoading={ViewModel.IsSaving}
                      OnClick={() => {
                        void ViewModel.Save();
                      }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </ITStack>
      </div>

      <ITConfirmDialog
        isOpen={ViewModel.IsConfirmingChange}
        onClose={ViewModel.CancelChange}
        onConfirm={ViewModel.ConfirmChange}
        title={Translation.t('Grades.LeaveTitle')}
        message={Translation.t('Grades.LeaveMessage')}
        confirmLabel={Translation.t('Grades.LeaveConfirm')}
        cancelLabel={Translation.t('Common.Cancel')}
        variant="danger"
      />
    </ITPage>
  );
}
