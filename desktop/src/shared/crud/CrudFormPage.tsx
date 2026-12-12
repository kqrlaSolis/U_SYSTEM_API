import {
  ITInput,
  ITMultiSelect,
  ITPage,
  ITSelect,
  ITSlideToggle,
  ITStack,
} from '@axzydev/axzy_ui_system';
import type React from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { AppButton, DateInput, FormField, SearchSelect } from '../components';
import { usePermissions } from '../auth/usePermissions';
import { useCatalogOptions } from '../catalogs/useCatalogOptions';
import type {
  CrudCatalogKey,
  CrudConfig,
  CrudField,
  CrudFieldEditorProps,
  CrudOption,
  CrudRow,
} from './CrudTypes';
import { useCrudFormViewModel } from './useCrudFormViewModel';

// Catálogo completo del que sale cada subconjunto, para encontrar el valor ya guardado
const FullCatalog: Partial<Record<CrudCatalogKey, CrudCatalogKey>> = { CurrentTerms: 'Terms' };

export interface CrudFormPageProps<TRow extends CrudRow, TRequest> {
  Config: CrudConfig<TRow, TRequest>;
  // Editores propios del módulo, por nombre de campo, para datos que no caben en un input
  FieldEditors?: Record<string, ComponentType<CrudFieldEditorProps>>;
}

// Pantalla de alta/edición genérica: un ITPage con los campos declarados en la config.
export function CrudFormPage<TRow extends CrudRow, TRequest>({
  Config,
  FieldEditors,
}: CrudFormPageProps<TRow, TRequest>) {
  const Params = useParams<{ Id?: string }>();
  const ParsedId = Params.Id === undefined ? Number.NaN : Number(Params.Id);
  const Id = Number.isFinite(ParsedId) ? ParsedId : undefined;
  const ViewModel = useCrudFormViewModel(Config, Id);
  const Translation = useTranslation();
  const Navigator = useNavigate();
  const Permissions = usePermissions();
  const VisibleFields = Config.Fields.filter(
    (Field) => Field.Permission === undefined || Permissions.Can(Field.Permission),
  );
  const Catalogs = useCatalogOptions(
    VisibleFields.flatMap((Field) => {
      if (Field.CatalogKey === undefined) {
        return [];
      }
      return [Field.CatalogKey, FullCatalog[Field.CatalogKey] ?? Field.CatalogKey];
    }),
  );

  const StudentField = Config.Fields.find((Field) => Field.CatalogKey === 'Students');
  const FindStudent = (StudentId: string): CrudOption | undefined =>
    Catalogs.Students.find((Option) => Option.value === StudentId);

  // Los datos del alumno que no se guardan en el registro (su plan) se leen del catálogo
  const ResolveFieldValue = (Field: CrudField): string => {
    const Value = ViewModel.Values[Field.Name] ?? '';
    if (Value.length > 0 || Field.StudentKey === undefined || StudentField === undefined) {
      return Value;
    }
    return FindStudent(ViewModel.Values[StudentField.Name] ?? '')?.[Field.StudentKey] ?? '';
  };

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

      // Lo inactivo (materias, docentes) no se ofrece
      Items = Items.filter((Option) => Option.isActive !== 'false');

      // Al editar, conserva el valor actual aunque ya no esté en el subconjunto (p. ej. periodo no corriente).
      const SelectedValue = ResolveFieldValue(Field);
      if (SelectedValue.length > 0 && !Items.some((Option) => Option.value === SelectedValue)) {
        const Current = Catalogs[FullCatalog[Field.CatalogKey] ?? Field.CatalogKey].find(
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

    if (Field.CatalogKey === 'Students') {
      const MatchedStudent = FindStudent(NextValue);
      for (const Derived of Config.Fields) {
        if (Derived.StudentKey !== undefined) {
          ViewModel.SetValue(Derived.Name, MatchedStudent?.[Derived.StudentKey] ?? '');
        }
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

  const RenderFieldEditor = (Field: CrudField, Editor: ComponentType<CrudFieldEditorProps>) => (
    <Editor
      Value={ViewModel.Values[Field.Name] ?? ''}
      OnChange={(Value) => {
        ViewModel.SetValue(Field.Name, Value);
      }}
      IsDisabled={ViewModel.IsSubmitting}
    />
  );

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
        {VisibleFields.map((Field) => (
          <FormField
            key={Field.Name}
            Label={Translation.t(Field.LabelKey)}
            HtmlFor={Field.Name}
            IsRequired={Field.Required}
            ErrorMessage={ViewModel.Errors[Field.Name]}
            HelpText={Field.HelpKey !== undefined ? Translation.t(Field.HelpKey) : undefined}
          >
            {FieldEditors?.[Field.Name] !== undefined ? (
              RenderFieldEditor(Field, FieldEditors[Field.Name])
            ) : Field.Type === 'switch' ? (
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
            ) : Field.Type === 'searchselect' ? (
              <SearchSelect
                Name={Field.Name}
                Options={ResolveFieldOptions(Field)}
                Value={ViewModel.Values[Field.Name] ?? ''}
                Placeholder={
                  Field.PlaceholderKey !== undefined
                    ? Translation.t(Field.PlaceholderKey)
                    : undefined
                }
                OnChange={(Value) => {
                  HandleSelectChange(Field, Value);
                }}
                IsDisabled={ViewModel.IsSubmitting}
              />
            ) : Field.Type === 'select' ? (
              <ITSelect
                name={Field.Name}
                options={ResolveFieldOptions(Field)}
                value={ResolveFieldValue(Field)}
                placeholder={
                  Field.PlaceholderKey !== undefined
                    ? Translation.t(Field.PlaceholderKey)
                    : undefined
                }
                onChange={(Event: React.ChangeEvent<HTMLSelectElement>) => {
                  HandleSelectChange(Field, Event.target.value);
                }}
                disabled={ViewModel.IsSubmitting || Field.StudentKey !== undefined}
              />
            ) : Field.Type === 'date' ? (
              <DateInput
                Name={Field.Name}
                Value={ViewModel.Values[Field.Name] ?? ''}
                OnChange={(Value) => {
                  ViewModel.SetValue(Field.Name, Value);
                }}
                IsDisabled={ViewModel.IsSubmitting}
              />
            ) : (
              <ITInput
                name={Field.Name}
                type={Field.Type ?? 'text'}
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
