import {
  ITInput,
  ITMultiSelect,
  ITPage,
  ITSelect,
  ITSlideToggle,
  ITStack,
} from '@axzydev/axzy_ui_system';
import type { ITInputProps } from '@axzydev/axzy_ui_system';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { AppButton, FormField } from '../components';
import { useCatalogOptions } from '../catalogs/useCatalogOptions';
import type { CrudConfig, CrudField, CrudOption, CrudRow } from './CrudTypes';
import { useCrudFormViewModel } from './useCrudFormViewModel';

export interface CrudFormPageProps<TRow extends CrudRow, TRequest> {
  Config: CrudConfig<TRow, TRequest>;
}

// Pantalla de alta/edición genérica: un ITPage con los campos declarados en la config.
export function CrudFormPage<TRow extends CrudRow, TRequest>({
  Config,
}: CrudFormPageProps<TRow, TRequest>) {
  const Params = useParams<{ Id?: string }>();
  const ParsedId = Params.Id === undefined ? Number.NaN : Number(Params.Id);
  const Id = Number.isFinite(ParsedId) ? ParsedId : undefined;
  const ViewModel = useCrudFormViewModel(Config, Id);
  const Translation = useTranslation();
  const Navigator = useNavigate();
  const HasCatalogFields = Config.Fields.some((Field) => Field.CatalogKey !== undefined);
  const Catalogs = useCatalogOptions(HasCatalogFields);

  const ResolveFieldOptions = (Field: CrudField): CrudOption[] => {
    if (Field.CatalogKey !== undefined) {
      let Items = Catalogs[Field.CatalogKey];
      const SelectedTermId = ViewModel.Values.AcademicTermId ?? '';
      if (
        (Field.CatalogKey === 'OpenGroups' || Field.CatalogKey === 'Groups') &&
        SelectedTermId.length > 0
      ) {
        return Items.filter((Option) => Option.academicTermId === SelectedTermId);
      }

      const SelectedCareerId = ViewModel.Values.CareerId ?? '';
      if (Field.CatalogKey === 'Plans' && SelectedCareerId.length > 0) {
        Items = Items.filter((Option) => Option.careerId === SelectedCareerId);
      }

      // Al editar, conserva el valor actual aunque ya no esté en el subconjunto (p. ej. periodo no corriente).
      const SelectedValue = ViewModel.Values[Field.Name] ?? '';
      if (SelectedValue.length > 0 && !Items.some((Option) => Option.value === SelectedValue)) {
        const Current = Catalogs[Field.CatalogKey === 'CurrentTerms' ? 'Terms' : Field.CatalogKey].find(
          (Option) => Option.value === SelectedValue,
        );
        if (Current !== undefined) {
          Items = [Current, ...Items];
        }
      }

      return Items;
    }

    return (Field.Options ?? []).map((Option) => ({
      ...Option,
      label: Option.labelKey !== undefined ? Translation.t(Option.labelKey) : Option.label,
    }));
  };

  const HandleSelectChange = (Field: CrudField, NextValue: string) => {
    ViewModel.SetValue(Field.Name, NextValue);

    if (Field.CatalogKey === 'Students' && 'CareerId' in ViewModel.Values) {
      const MatchedStudent = Catalogs.Students.find((Option) => Option.value === NextValue);
      if (MatchedStudent?.careerId !== undefined && MatchedStudent.careerId.length > 0) {
        ViewModel.SetValue('CareerId', MatchedStudent.careerId);
      }
    }

    if (Field.Name === 'CareerId' && 'StudyPlanId' in ViewModel.Values) {
      const SelectedPlanId = ViewModel.Values.StudyPlanId ?? '';
      const SelectedPlan = Catalogs.Plans.find((Option) => Option.value === SelectedPlanId);
      if (SelectedPlan !== undefined && SelectedPlan.careerId !== NextValue) {
        ViewModel.SetValue('StudyPlanId', '');
      }
    }

    if (Field.Name === 'AcademicTermId' && 'ClassGroupIds' in ViewModel.Values) {
      ViewModel.SetValue('ClassGroupIds', '');
    }
  };

  const ParseSelectedValues = (RawValue: string | undefined): string[] =>
    (RawValue ?? '')
      .split(',')
      .map((Item) => Item.trim())
      .filter((Item) => Item.length > 0);

  const HandleSubmit = (Event: React.FormEvent<HTMLFormElement>) => {
    Event.preventDefault();
    void ViewModel.Submit();
  };

  return (
    <ITPage
      title={Translation.t(ViewModel.IsEditing ? Config.EditKey : Config.NewKey)}
      description={Translation.t(Config.SubtitleKey)}
      maxWidth="5xl"
      loading={ViewModel.IsLoading}
      error={ViewModel.ErrorMessage ?? undefined}
      errorTitle={Translation.t('Common.Error')}
      errorActionLabel={Translation.t('Common.Retry')}
      onRetry={ViewModel.Reload}
      actions={
        <AppButton
          Label={Translation.t('Common.Cancel')}
          Variant="text"
          OnClick={() => Navigator(Config.Route)}
        />
      }
    >
      <form className="USystemStackForm" onSubmit={HandleSubmit} noValidate>
        {Config.Fields.map((Field) => (
          <FormField
            key={Field.Name}
            Label={Translation.t(Field.LabelKey)}
            HtmlFor={Field.Name}
            IsRequired={Field.Required}
            ErrorMessage={ViewModel.Errors[Field.Name]}
          >
            {Field.Type === 'switch' ? (
              <ITSlideToggle
                isOn={ViewModel.Values[Field.Name] === 'true'}
                onToggle={(Checked: boolean) => {
                  ViewModel.SetValue(Field.Name, Checked ? 'true' : 'false');
                }}
                disabled={ViewModel.IsSubmitting}
              />
            ) : Field.Type === 'multiselect' ? (
              <ITMultiSelect
                name={Field.Name}
                options={ResolveFieldOptions(Field)}
                value={ParseSelectedValues(ViewModel.Values[Field.Name])}
                placeholder={
                  Field.PlaceholderKey !== undefined
                    ? Translation.t(Field.PlaceholderKey)
                    : undefined
                }
                searchable={Field.CatalogKey !== undefined}
                onChange={(NextValues: (string | number)[]) => {
                  ViewModel.SetValue(Field.Name, NextValues.map(String).join(', '));
                }}
                disabled={ViewModel.IsSubmitting}
              />
            ) : Field.Type === 'select' ? (
              <ITSelect
                name={Field.Name}
                options={ResolveFieldOptions(Field)}
                value={ViewModel.Values[Field.Name] ?? ''}
                placeholder={
                  Field.PlaceholderKey !== undefined
                    ? Translation.t(Field.PlaceholderKey)
                    : undefined
                }
                onChange={(Event: React.ChangeEvent<HTMLSelectElement>) => {
                  HandleSelectChange(Field, Event.target.value);
                }}
                disabled={ViewModel.IsSubmitting}
              />
            ) : (
              <ITInput
                name={Field.Name}
                // ITInput pasa el tipo tal cual al <input>, pero sus tipos no declaran 'date'.
                // No se usa ITDatePicker: al salir con una fecha inválida la reemplaza por la de hoy.
                type={(Field.Type ?? 'text') as ITInputProps['type']}
                value={ViewModel.Values[Field.Name] ?? ''}
                onChange={(Event: React.ChangeEvent<HTMLInputElement>) => {
                  ViewModel.SetValue(Field.Name, Event.target.value);
                }}
                disabled={ViewModel.IsSubmitting}
              />
            )}
          </FormField>
        ))}

        <ITStack spacing={2}>
          <AppButton
            Type="submit"
            Label={Translation.t('Common.Save')}
            IsLoading={ViewModel.IsSubmitting}
          />
        </ITStack>
      </form>
    </ITPage>
  );
}
