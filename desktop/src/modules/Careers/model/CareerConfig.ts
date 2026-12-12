import type { CrudConfig, CrudOption } from '../../../shared/crud';
import I18next from '../../../shared/i18n/Config';
import type { Career, CareerRequest } from './Career';
import { CareersService } from './CareersService';

const LevelOptions: CrudOption[] = [
  { value: 'Licenciatura', label: 'Licenciatura', labelKey: 'Careers.Levels.Bachelor' },
  { value: 'Maestría', label: 'Maestría', labelKey: 'Careers.Levels.Master' },
  { value: 'Doctorado', label: 'Doctorado', labelKey: 'Careers.Levels.Doctorate' },
];

const LevelLabelKeys: Record<string, string> = {
  licenciatura: 'Careers.Levels.Bachelor',
  bachelor: 'Careers.Levels.Bachelor',
  maestría: 'Careers.Levels.Master',
  maestria: 'Careers.Levels.Master',
  master: 'Careers.Levels.Master',
  doctorado: 'Careers.Levels.Doctorate',
  doctorate: 'Careers.Levels.Doctorate',
};

const CanonicalLevels: Record<string, string> = {
  licenciatura: 'Licenciatura',
  bachelor: 'Licenciatura',
  maestría: 'Maestría',
  maestria: 'Maestría',
  master: 'Maestría',
  doctorado: 'Doctorado',
  doctorate: 'Doctorado',
};

const ModalityOptions: CrudOption[] = [
  { value: 'Escolarizada', label: 'Escolarizada', labelKey: 'Careers.Modalities.Schooled' },
  { value: 'Sabatina', label: 'Sabatina', labelKey: 'Careers.Modalities.Saturday' },
  { value: 'Dominical', label: 'Dominical', labelKey: 'Careers.Modalities.Sunday' },
];

const ModalityLabelKeys: Record<string, string> = {
  escolarizada: 'Careers.Modalities.Schooled',
  schooled: 'Careers.Modalities.Schooled',
  sabatina: 'Careers.Modalities.Saturday',
  saturday: 'Careers.Modalities.Saturday',
  dominical: 'Careers.Modalities.Sunday',
  sunday: 'Careers.Modalities.Sunday',
};

const CanonicalModalities: Record<string, string> = {
  escolarizada: 'Escolarizada',
  schooled: 'Escolarizada',
  sabatina: 'Sabatina',
  saturday: 'Sabatina',
  dominical: 'Dominical',
  sunday: 'Dominical',
};

// Normaliza el nivel guardado para preseleccionarlo en edición
const NormalizeLevel = (RawLevel: string): string => {
  const Trimmed = RawLevel.trim();
  return CanonicalLevels[Trimmed.toLowerCase()] ?? Trimmed;
};

// Muestra el nivel traducido al idioma activo en la tabla
const FormatLevel = (RawLevel: string): string => {
  const Trimmed = RawLevel.trim();
  const Key = LevelLabelKeys[Trimmed.toLowerCase()];
  return Key !== undefined ? I18next.t(Key) : Trimmed;
};

// Normaliza valores guardados (independiente de mayúsculas) para preseleccionar en edición
const NormalizeModalities = (RawModality: string): string =>
  RawModality.split(',')
    .map((Item) => Item.trim())
    .filter((Item) => Item.length > 0)
    .map((Item) => CanonicalModalities[Item.toLowerCase()] ?? Item)
    .join(', ');

// Muestra las modalidades traducidas al idioma activo en la tabla
const FormatModality = (RawModality: string): string =>
  RawModality.split(',')
    .map((Item) => Item.trim())
    .filter((Item) => Item.length > 0)
    .map((Item) => {
      const Key = ModalityLabelKeys[Item.toLowerCase()];
      return Key !== undefined ? I18next.t(Key) : Item;
    })
    .join(', ');

// Configuración del CRUD de carreras: columnas, campos y llamadas a la API.
export const CareerConfig: CrudConfig<Career, CareerRequest> = {
  Route: '/careers',
  TitleKey: 'Careers.Title',
  SubtitleKey: 'Careers.Subtitle',
  NewKey: 'Careers.New',
  EditKey: 'Careers.Edit',
  EmptyKey: 'Careers.Empty',
  SearchKey: 'Careers.Search',

  PermissionView: 'Careers.View',
  PermissionCreate: 'Careers.Create',
  PermissionEdit: 'Careers.Edit',
  PermissionDelete: 'Careers.Delete',

  Filters: [{ Field: 'IsActive', LabelKey: 'Careers.Filters.Active', OptionsKey: 'ActiveStatus' }],

  Columns: [
    { Field: 'Code', HeaderKey: 'Careers.Columns.Code' },
    { Field: 'Name', HeaderKey: 'Careers.Columns.Name' },
    {
      Field: 'Level',
      HeaderKey: 'Careers.Columns.Level',
      Render: (Row) => FormatLevel(Row.Level),
    },
    { Field: 'TermCount', HeaderKey: 'Careers.Columns.TermCount', Type: 'number' },
    { Field: 'TotalCredits', HeaderKey: 'Careers.Columns.TotalCredits', Type: 'number' },
    {
      Field: 'Modality',
      HeaderKey: 'Careers.Columns.Modality',
      Render: (Row) => FormatModality(Row.Modality),
    },
    { Field: 'IsActive', HeaderKey: 'Careers.Columns.IsActive', Type: 'boolean' },
  ],

  Fields: [
    { Name: 'Code', LabelKey: 'Careers.Columns.Code', Required: true },
    { Name: 'Name', LabelKey: 'Careers.Columns.Name', Required: true },
    {
      Name: 'Level',
      LabelKey: 'Careers.Columns.Level',
      Type: 'select',
      Options: LevelOptions,
      PlaceholderKey: 'Careers.LevelPlaceholder',
      Required: true,
    },
    { Name: 'TermCount', LabelKey: 'Careers.Columns.TermCount', Type: 'number', Required: true },
    { Name: 'TotalCredits', LabelKey: 'Careers.Columns.TotalCredits', Type: 'number', Required: true },
    {
      Name: 'Modality',
      LabelKey: 'Careers.Columns.Modality',
      Type: 'multiselect',
      Options: ModalityOptions,
      PlaceholderKey: 'Careers.ModalityPlaceholder',
      Required: true,
    },
    { Name: 'IsActive', LabelKey: 'Careers.Columns.IsActive', Type: 'switch' },
  ],

  EmptyForm: {
    Code: '',
    Name: '',
    Level: '',
    TermCount: '',
    TotalCredits: '',
    Modality: '',
    IsActive: 'true',
  },

  List: (Page, PageSize, Search, Filters) => CareersService.GetPaged(Page, PageSize, Search, Filters),
  Load: (Id) => CareersService.GetById(Id),
  Create: (Request) => CareersService.Create(Request),
  Update: (Id, Request) => CareersService.Update(Id, Request),
  Remove: (Id) => CareersService.Delete(Id),

  ToForm: (Row: Career) => ({
    Code: Row.Code,
    Name: Row.Name,
    Level: NormalizeLevel(Row.Level),
    TermCount: String(Row.TermCount),
    TotalCredits: String(Row.TotalCredits),
    Modality: NormalizeModalities(Row.Modality),
    IsActive: Row.IsActive ? 'true' : 'false',
  }),

  FromForm: (Values) => ({
    Code: Values.Code.trim(),
    Name: Values.Name.trim(),
    Level: Values.Level.trim(),
    TermCount: Number(Values.TermCount),
    TotalCredits: Number(Values.TotalCredits),
    Modality: Values.Modality.trim(),
    IsActive: Values.IsActive === 'true',
  }),
};
