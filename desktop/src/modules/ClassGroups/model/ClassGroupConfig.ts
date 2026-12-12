import type { CrudConfig } from '../../../shared/crud';
import type { ClassGroup, ClassGroupRequest } from './ClassGroup';
import { ClassGroupsService } from './ClassGroupsService';
import { SchedulesFromForm, SchedulesToForm, ValidateSchedules } from './ScheduleForm';

const StatusOptions = [
  { value: 'Open', label: 'Abierto' },
  { value: 'Closed', label: 'Cerrado' },
  { value: 'Cancelled', label: 'Cancelado' },
];

// CRUD de grupos de clase con horarios.
export const ClassGroupConfig: CrudConfig<ClassGroup, ClassGroupRequest> = {
  Route: '/class-groups',
  TitleKey: 'ClassGroups.Title',
  SubtitleKey: 'ClassGroups.Subtitle',
  NewKey: 'ClassGroups.New',
  EditKey: 'ClassGroups.Edit',
  EmptyKey: 'ClassGroups.Empty',
  SearchKey: 'ClassGroups.Search',

  PermissionView: 'ClassGroups.View',
  PermissionCreate: 'ClassGroups.Create',
  PermissionEdit: 'ClassGroups.Edit',
  PermissionDelete: 'ClassGroups.Delete',

  Columns: [
    { Field: 'Code', HeaderKey: 'ClassGroups.Columns.Code' },
    { Field: 'AcademicTermId', HeaderKey: 'ClassGroups.Columns.Term', CatalogKey: 'Terms' },
    { Field: 'SubjectId', HeaderKey: 'ClassGroups.Columns.Subject', CatalogKey: 'Subjects' },
    { Field: 'TeacherId', HeaderKey: 'ClassGroups.Columns.Teacher', CatalogKey: 'Teachers' },
    { Field: 'Classroom', HeaderKey: 'ClassGroups.Columns.Classroom' },
    { Field: 'Capacity', HeaderKey: 'ClassGroups.Columns.Capacity', Type: 'number' },
    { Field: 'EnrolledCount', HeaderKey: 'ClassGroups.Columns.Enrolled', Type: 'number' },
    {
      Field: 'Status',
      HeaderKey: 'ClassGroups.Columns.Status',
      Render: (Row) =>
        StatusOptions.find((Option) => Option.value === Row.Status)?.label ?? Row.Status,
    },
  ],

  Fields: [
    { Name: 'Code', LabelKey: 'ClassGroups.Columns.Code', Required: true },
    {
      Name: 'AcademicTermId',
      LabelKey: 'ClassGroups.Columns.Term',
      Type: 'select',
      CatalogKey: 'Terms',
      PlaceholderKey: 'ClassGroups.Placeholders.Term',
      Required: true,
    },
    {
      Name: 'SubjectId',
      LabelKey: 'ClassGroups.Columns.Subject',
      Type: 'searchselect',
      CatalogKey: 'Subjects',
      PlaceholderKey: 'ClassGroups.Placeholders.Subject',
      Required: true,
    },
    {
      Name: 'TeacherId',
      LabelKey: 'ClassGroups.Columns.Teacher',
      Type: 'searchselect',
      CatalogKey: 'Teachers',
      PlaceholderKey: 'ClassGroups.Placeholders.Teacher',
      Required: true,
    },
    { Name: 'Classroom', LabelKey: 'ClassGroups.Columns.Classroom' },
    { Name: 'Capacity', LabelKey: 'ClassGroups.Columns.Capacity', Type: 'number', Required: true },
    { Name: 'Status', LabelKey: 'ClassGroups.Columns.Status', Type: 'select', Options: StatusOptions },
    // Se captura con ScheduleEditor (ver ClassGroupFormPage)
    { Name: 'Schedules', LabelKey: 'ClassGroups.Fields.Schedules' },
  ],

  EmptyForm: {
    Code: '',
    AcademicTermId: '',
    SubjectId: '',
    TeacherId: '',
    Classroom: '',
    Capacity: '30',
    Status: 'Open',
    Schedules: '',
  },

  List: (Page, PageSize, Search) => ClassGroupsService.GetPaged(Page, PageSize, Search),
  Load: (Id) => ClassGroupsService.GetById(Id),
  Create: (Request) => ClassGroupsService.Create(Request),
  Update: (Id, Request) => ClassGroupsService.Update(Id, Request),
  Remove: (Id) => ClassGroupsService.Delete(Id),

  Validate: (Values) => ValidateSchedules(Values.Schedules),

  ToForm: (Row: ClassGroup) => ({
    Code: Row.Code,
    AcademicTermId: String(Row.AcademicTermId),
    SubjectId: String(Row.SubjectId),
    TeacherId: String(Row.TeacherId),
    Classroom: Row.Classroom ?? '',
    Capacity: String(Row.Capacity),
    Status: Row.Status,
    Schedules: SchedulesToForm(Row.Schedules),
  }),

  FromForm: (Values) => ({
    Code: Values.Code.trim(),
    AcademicTermId: Number(Values.AcademicTermId),
    SubjectId: Number(Values.SubjectId),
    TeacherId: Number(Values.TeacherId),
    Classroom: Values.Classroom.trim() === '' ? null : Values.Classroom.trim(),
    Capacity: Number(Values.Capacity),
    Status: Values.Status,
    Schedules: SchedulesFromForm(Values.Schedules),
  }),
};
