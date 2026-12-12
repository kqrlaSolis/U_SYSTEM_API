import type { CrudConfig } from '../../../shared/crud';
import type { Enrollment, EnrollmentRequest } from './Enrollment';
import { EnrollmentsService } from './EnrollmentsService';

// Inscripción de primer ingreso: selectores de alumno, periodo, carrera y grupos abiertos.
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
    { Field: 'StudentId', HeaderKey: 'Enrollments.Columns.Student', Type: 'number' },
    { Field: 'AcademicTermId', HeaderKey: 'Enrollments.Columns.Term', Type: 'number' },
    { Field: 'CareerId', HeaderKey: 'Enrollments.Columns.Career', Type: 'number' },
    { Field: 'Type', HeaderKey: 'Enrollments.Columns.Type' },
    { Field: 'Status', HeaderKey: 'Enrollments.Columns.Status' },
  ],

  Fields: [
    {
      Name: 'StudentId',
      LabelKey: 'Enrollments.Fields.Student',
      Type: 'select',
      CatalogKey: 'Students',
      PlaceholderKey: 'Enrollments.Placeholders.Student',
      Required: true,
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
      Name: 'CareerId',
      LabelKey: 'Enrollments.Fields.Career',
      Type: 'select',
      CatalogKey: 'Careers',
      PlaceholderKey: 'Enrollments.Placeholders.Career',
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
    ClassGroupIds: '',
    Notes: '',
  },

  List: (Page, PageSize, Search) => EnrollmentsService.GetPaged(Page, PageSize, Search),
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
