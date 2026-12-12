import type { ReactNode } from 'react';
import type { DataTableColumn, RowActionIconName } from '../components';
import type { FilterField } from './FilterBar';
import type { PagedResult } from '../http/ApiResponse';

// Tipos del CRUD genérico: cada módulo solo declara columnas, campos y servicios.

export interface CrudRow {
  Id: number;
}

export type CrudFieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'password'
  | 'date'
  | 'switch'
  | 'select'
  | 'multiselect';

export interface CrudOption {
  value: string;
  label: string;
  // Compatibilidad con OptionType de AXZY UI (índice de cadenas; admite labelKey opcional)
  [Key: string]: string;
}

export type CrudCatalogKey =
  | 'Careers'
  | 'Terms'
  | 'CurrentTerms'
  | 'Plans'
  | 'Students'
  | 'Groups'
  | 'OpenGroups';

export interface CrudField {
  Name: string;
  LabelKey: string;
  Type?: CrudFieldType;
  Required?: boolean;
  PlaceholderKey?: string;
  // Opciones dinámicas cargadas desde los catálogos de la API
  CatalogKey?: CrudCatalogKey;
  // Opciones de un campo select o multiselect (valores estáticos del catálogo)
  Options?: CrudOption[];
}

export interface CrudColumn<TRow> {
  Field: string;
  HeaderKey: string;
  Type?: DataTableColumn<TRow>['Type'];
  Render?: (Row: TRow) => ReactNode;
}

// Acción extra de una fila. Es solo datos: el botón lo dibuja CrudListPage (la View).
export interface CrudRowAction<TRow> {
  Name: string;
  LabelKey: string;
  // Ícono del botón; LabelKey queda como nombre accesible y tooltip
  Icon: RowActionIconName;
  // Permiso que exige la API para esta acción; sin él el botón no se muestra
  Permission?: string;
  Color?: 'primary' | 'danger';
  // Si no se indica, la acción aparece en todas las filas
  IsVisible?: (Row: TRow) => boolean;
  // Aviso de éxito; si no se indica se usa Common.ActionSuccess
  SuccessKey?: string;
  Run: (Row: TRow) => Promise<unknown>;
}

export interface CrudConfig<TRow extends CrudRow, TRequest> {
  // Ruta base de la pantalla (minúsculas con guiones)
  Route: string;
  TitleKey: string;
  SubtitleKey: string;
  NewKey: string;
  EditKey: string;
  EmptyKey: string;
  SearchKey: string;

  PermissionView: string;
  PermissionCreate: string;
  PermissionEdit: string;
  // Vacío cuando el módulo no permite eliminar (solo desactivar)
  PermissionDelete?: string;

  Columns: CrudColumn<TRow>[];
  Fields: CrudField[];
  EmptyForm: Record<string, string>;

  // Filtros opcionales de la tabla (se envían al API como query string)
  Filters?: FilterField[];

  List: (
    Page: number,
    PageSize: number,
    Search: string,
    Filters: Record<string, string>,
  ) => Promise<PagedResult<TRow>>;
  Load: (Id: number) => Promise<TRow>;
  Create: (Request: TRequest) => Promise<TRow>;
  Update: (Id: number, Request: TRequest) => Promise<TRow>;
  Remove?: (Id: number) => Promise<void>;

  // Acciones extra por fila: el listado dibuja un botón por acción y recarga al terminar
  RowActions?: CrudRowAction<TRow>[];

  ToForm: (Row: TRow) => Record<string, string>;
  FromForm: (Values: Record<string, string>) => TRequest;
}
