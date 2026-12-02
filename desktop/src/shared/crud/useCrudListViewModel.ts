import { useCallback, useEffect, useState } from 'react';
import { usePermissions } from '../auth/usePermissions';
import I18next from '../i18n/Config';
import { Toast } from '../notifications/Toast';
import type { CrudConfig, CrudRow, CrudRowAction } from './CrudTypes';

const DefaultPageSize = 20;

// ViewModel genérico de listado: paginación, búsqueda, permisos y baja.
export function useCrudListViewModel<TRow extends CrudRow, TRequest>(
  Config: CrudConfig<TRow, TRequest>,
) {
  const Permissions = usePermissions();
  const [Items, SetItems] = useState<TRow[]>([]);
  const [TotalCount, SetTotalCount] = useState(0);
  const [Page, SetPage] = useState(1);
  const [Search, SetSearch] = useState('');
  const [Filters, SetFilters] = useState<Record<string, string>>({});
  const [IsLoading, SetIsLoading] = useState(true);
  const [ErrorMessage, SetErrorMessage] = useState<string | null>(null);

  const Load = useCallback(async () => {
    SetIsLoading(true);
    SetErrorMessage(null);

    try {
      const Result = await Config.List(Page, DefaultPageSize, Search, Filters);
      SetItems(Result.Items);
      SetTotalCount(Result.TotalCount);
    } catch (CaughtError) {
      SetErrorMessage(Toast.FromError(CaughtError));
    } finally {
      SetIsLoading(false);
    }
  }, [Config, Filters, Page, Search]);

  useEffect(() => {
    void Load();
  }, [Load]);

  // Cambiar un filtro siempre vuelve a la primera página
  const SetFilter = useCallback((Field: string, Value: string) => {
    SetFilters((Current) => ({ ...Current, [Field]: Value }));
    SetPage(1);
  }, []);

  const ClearFilters = useCallback(() => {
    SetFilters({});
    SetPage(1);
  }, []);

  const Remove = useCallback(
    async (Row: TRow) => {
      if (Config.Remove === undefined) {
        return;
      }

      try {
        await Config.Remove(Row.Id);
        Toast.Success(I18next.t('Common.DeletedSuccess'));
        await Load();
      } catch (CaughtError) {
        Toast.FromError(CaughtError);
      }
    },
    [Config, Load],
  );

  // Acciones extra de fila: avisan el resultado y recargan el listado
  const RunAction = useCallback(
    async (Action: CrudRowAction<TRow>, Row: TRow) => {
      try {
        await Action.Run(Row);
        Toast.Success(I18next.t(Action.SuccessKey ?? 'Common.ActionSuccess'));
        await Load();
      } catch (CaughtError) {
        Toast.FromError(CaughtError);
      }
    },
    [Load],
  );

  return {
    Items,
    TotalCount,
    Page,
    Search,
    IsLoading,
    ErrorMessage,
    PageSize: DefaultPageSize,
    CanCreate: Permissions.Can(Config.PermissionCreate),
    CanRunAction: (Permission?: string) => Permission === undefined || Permissions.Can(Permission),
    CanEdit: Permissions.Can(Config.PermissionEdit),
    CanDelete:
      Config.PermissionDelete !== undefined && Permissions.Can(Config.PermissionDelete) && Config.Remove !== undefined,
    Filters,
    SetPage,
    SetSearch,
    SetFilter,
    ClearFilters,
    Reload: Load,
    Remove,
    RunAction,
  };
}
