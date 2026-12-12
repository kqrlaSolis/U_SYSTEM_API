import { ITBadget, ITCard, ITMultiSelect, ITPage, ITSelect, ITStack, ITText } from '@axzydev/axzy_ui_system';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton, DataTable, FormField, SearchSelect } from '../../../shared/components';
import type { DataTableColumn } from '../../../shared/components';
import type { EligibleSubject } from '../viewmodel/useReEnrollmentViewModel';
import { useReEnrollmentViewModel } from '../viewmodel/useReEnrollmentViewModel';

// Reinscripción: propuesta de materias elegibles y alta de la inscripción.
export function ReEnrollmentPage() {
  const ViewModel = useReEnrollmentViewModel();
  const Translation = useTranslation();

  const Columns: DataTableColumn<EligibleSubject>[] = [
    { Field: 'Code', Header: Translation.t('ReEnrollments.Columns.Code') },
    { Field: 'Name', Header: Translation.t('ReEnrollments.Columns.Name') },
    { Field: 'Credits', Header: Translation.t('ReEnrollments.Columns.Credits'), Type: 'number' },
    { Field: 'TermNumber', Header: Translation.t('ReEnrollments.Columns.Term'), Type: 'number' },
    {
      Field: 'IsEligible',
      Header: Translation.t('ReEnrollments.Columns.Eligible'),
      Render: (Row) => (
        <ITBadget
          label={
            Row.IsEligible
              ? Translation.t('ReEnrollments.Eligible')
              : Translation.t('ReEnrollments.Blocked')
          }
          color={Row.IsEligible ? 'success' : 'gray'}
          size="sm"
        />
      ),
    },
  ];

  return (
    <ITPage
      title={Translation.t('ReEnrollments.Title')}
      description={Translation.t('ReEnrollments.Subtitle')}
      maxWidth="7xl"
    >
      <ITStack spacing={4}>
        <div className="USystemToolbar">
          <div className="USystemToolbarField">
            <FormField Label={Translation.t('Tracking.Student')} HtmlFor="ReEnrollmentStudentId">
              <SearchSelect
                Name="ReEnrollmentStudentId"
                Options={ViewModel.Students}
                Value={ViewModel.StudentId}
                OnChange={ViewModel.SelectStudent}
                Placeholder={Translation.t('Common.SearchStudent')}
                IsDisabled={ViewModel.IsLoading}
              />
            </FormField>
          </div>
          <AppButton
            Label={Translation.t('ReEnrollments.Propose')}
            IsLoading={ViewModel.IsLoading}
            OnClick={() => {
              void ViewModel.Propose();
            }}
          />
        </div>

        {ViewModel.Proposal !== null && (
          <ITCard
            title={Translation.t('ReEnrollments.ProposalTitle', {
              Term: ViewModel.Proposal.NextTermNumber,
            })}
          >
            <ITStack spacing={3}>
              <ITText as="p" muted>
                {ViewModel.Proposal.StudentNumber} · {ViewModel.Proposal.FullName}
              </ITText>
              <DataTable<EligibleSubject>
                Columns={Columns}
                Rows={ViewModel.Proposal.Subjects}
                IsLoading={ViewModel.IsLoading}
                EmptyMessage={Translation.t('ReEnrollments.Empty')}
              />
            </ITStack>
          </ITCard>
        )}

        <ITCard title={Translation.t('ReEnrollments.CreateTitle')}>
          <ITStack spacing={3}>
            <FormField Label={Translation.t('ReEnrollments.Term')} HtmlFor="ReEnrollmentTermId" IsRequired>
              <ITSelect
                name="ReEnrollmentTermId"
                options={ViewModel.Terms}
                value={ViewModel.TermId}
                placeholder={Translation.t('Enrollments.Placeholders.Term')}
                onChange={(Event: React.ChangeEvent<HTMLSelectElement>) => {
                  ViewModel.SelectTerm(Event.target.value);
                }}
                disabled={ViewModel.IsLoading}
              />
            </FormField>
            <FormField Label={Translation.t('ReEnrollments.Groups')} HtmlFor="ReEnrollmentGroupIds" IsRequired>
              <ITMultiSelect
                name="ReEnrollmentGroupIds"
                options={ViewModel.Groups}
                value={ViewModel.GroupIds}
                placeholder={Translation.t(
                  ViewModel.TermId === ''
                    ? 'ReEnrollments.ChooseTermFirst'
                    : 'Enrollments.Placeholders.ClassGroupIds',
                )}
                searchable
                onChange={(Values: (string | number)[]) => {
                  ViewModel.SetGroupIds(Values.map(String));
                }}
                disabled={ViewModel.IsLoading || ViewModel.TermId === ''}
              />
            </FormField>
            {ViewModel.CanCreate && (
              <AppButton
                Label={Translation.t('ReEnrollments.Create')}
                IsLoading={ViewModel.IsLoading}
                OnClick={() => {
                  void ViewModel.Create();
                }}
              />
            )}
          </ITStack>
        </ITCard>
      </ITStack>
    </ITPage>
  );
}
