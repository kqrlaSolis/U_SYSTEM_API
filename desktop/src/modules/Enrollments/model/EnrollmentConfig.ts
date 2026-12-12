import type { CrudConfig } from '../../../shared/crud';
import I18next from '../../../shared/i18n/Config';
import type { Enrollment, EnrollmentRequest } from './Enrollment';
import { EnrollmentsService } from './EnrollmentsService';

// Inscripción de primer ingreso: buscador de alumno (trae su carrera y su plan), periodo y grupos abiertos.
export const EnrollmentConfig: CrudConfig<Enrollment, EnrollmentRequest> = {
  Route: '/enrollments',
  TitleKey: 'Enrollments.Title',
  SubtitleKey: 'Enrollments.Subtitle',
  NewKey: 'Enrollments.New',
  EditKey: 'Enrollments.Edit',
  EmptyKey: 'Enrollments.Empty',
  SearchKey: 'Enrollments.Search',

  PermissionView: 'Enrollments.View',
  PermissionCreate: 'Enrollments.Create',
  PermissionEdit: 'Enrollments.Create',

  Columns: [
    { Field: 'Id', HeaderKey: 'Enrollments.Columns.Id' },
    { Field: 'StudentId', HeaderKey: 'Enrollments.Columns.Student', CatalogKey: 'Students' },
    { Field: 'AcademicTermId', HeaderKey: 'Enrollments.Columns.Term', CatalogKey: 'Terms' },
    { Field: 'CareerId', HeaderKey: 'Enrollments.Columns.Career', CatalogKey: 'Careers' },
    {
      Field: 'Type',
      HeaderKey: 'Enrollments.Columns.Type',
      Render: (Row) => I18next.t(`Enrollments.Types.${Row.Type}`, { defaultValue: Row.Type }),
    },
    {
      Field: 'Status',
      HeaderKey: 'Enrollments.Columns.Status',
      Render: (Row) => I18next.t(`Enrollments.Statuses.${Row.Status}`, { defaultValue: Row.Status }),
    },
  ],

  Filters: [
    { Field: 'Status', LabelKey: 'Enrollments.Columns.Status', OptionsKey: 'EnrollmentStatuses' },
  ],

  Fields: [
    {
      Name: 'StudentId',
      LabelKey: 'Enrollments.Fields.Student',
      Type: 'searchselect',
      CatalogKey: 'Students',
      PlaceholderKey: 'Enrollments.Placeholders.Student',
      Required: true,
    },
    {
      Name: 'CareerId',
      LabelKey: 'Enrollments.Fields.Career',
      Type: 'select',
      CatalogKey: 'Careers',
      StudentKey: 'careerId',
      PlaceholderKey: 'Enrollments.Placeholders.FromStudent',
      Required: true,
    },
    {
      // Informativo: el plan pertenece al alumno y no se envía en la inscripción
      Name: 'StudyPlanId',
      LabelKey: 'Enrollments.Fields.StudyPlan',
      Type: 'select',
      CatalogKey: 'Plans',
      StudentKey: 'studyPlanId',
      PlaceholderKey: 'Enrollments.Placeholders.FromStudent',
    },
    {
      Name: 'AcademicTermId',
      LabelKey: 'Enrollments.Fields.Term',
      Type: 'select',
      CatalogKey: 'Terms',
      PlaceholderKey: 'Enrollments.Placeholders.Term',
      Required: true,
    },
    {
      Name: 'ClassGroupIds',
      LabelKey: 'Enrollments.Fields.ClassGroupIds',
      Type: 'multiselect',
      CatalogKey: 'OpenGroups',
      PlaceholderKey: 'Enrollments.Placeholders.ClassGroupIds',
      Required: true,
    },
    { Name: 'Notes', LabelKey: 'Enrollments.Fields.Notes' },
  ],

  EmptyForm: {
    StudentId: '',
    AcademicTermId: '',
    CareerId: '',
    StudyPlanId: '',
    ClassGroupIds: '',
    Notes: '',
  },

  List: (Page, PageSize, Search, Filters) =>
    EnrollmentsService.GetPaged(Page, PageSize, Search, Filters),
  Load: (Id) => EnrollmentsService.GetById(Id),
  Create: (Request) => EnrollmentsService.Create(Request),

  // Cancelar libera cupo en la API; el listado se recarga al terminar
  RowActions: [
    {
      Name: 'Cancel',
      LabelKey: 'Enrollments.CancelAction',
      Icon: 'Cancel',
      Permission: 'Enrollments.Cancel',
      Color: 'danger',
      IsVisible: (Row) => Row.Status !== 'Cancelled',
      SuccessKey: 'Enrollments.Cancelled',
      Run: (Row) => EnrollmentsService.Cancel(Row.Id, 'Cancelada desde el listado'),
    },
  ],
  // La inscripción no se edita: se cancela desde la API (POST /enrollments/{Id}/cancel)
  Update: async () => {
    throw new Error('EnrollmentsAreImmutable');
  },

  ToForm: (Row: Enrollment) => ({
    StudentId: String(Row.StudentId),
    AcademicTermId: String(Row.AcademicTermId),
    CareerId: String(Row.CareerId),
    ClassGroupIds: Row.ClassGroupIds.join(', '),
    Notes: Row.Notes ?? '',
    Status: Row.Status,
  }),

  FromForm: (Values) => ({
    StudentId: Number(Values.StudentId),
    AcademicTermId: Number(Values.AcademicTermId),
    CareerId: Number(Values.CareerId),
    Notes: Values.Notes.trim() === '' ? null : Values.Notes.trim(),
    ClassGroupIds: Values.ClassGroupIds
      .split(',')
      .map((Item) => Number(Item.trim()))
      .filter((Item) => Number.isFinite(Item) && Item > 0),
  }),
};
