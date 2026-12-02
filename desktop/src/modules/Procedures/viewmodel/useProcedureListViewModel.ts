import { useCallback, useState } from 'react';
import { usePermissions } from '../../../shared/auth/usePermissions';
import { DefaultPageSize, usePagedQuery } from '../../../shared/http/usePagedQuery';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { Procedure } from '../model/ProcedureType';
import { ProceduresService } from '../model/ProceduresService';

// ViewModel de solicitudes: listado, alta y emisión de trámites.
export function useProcedureListViewModel() {
  const Permissions = usePermissions();
  // Listado paginado en el servidor; las acciones (alta, cancelar/emitir) recargan la página actual
  const Paged = usePagedQuery<Procedure>({
    FetchPage: ProceduresService.GetProcedures,
    PageSize: DefaultPageSize,
  });
  const [ProcedureTypeId, SetProcedureTypeId] = useState('1');
  const [StudentId, SetStudentId] = useState('1');
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const Load = Paged.Reload;

  const Create = useCallback(async () => {
    const TypeId = Number(ProcedureTypeId);
    const ParsedStudentId = Number(StudentId);

    if (!Number.isFinite(TypeId) || TypeId <= 0 || !Number.isFinite(ParsedStudentId) || ParsedStudentId <= 0) {
      return;
    }

    SetIsSubmitting(true);

    try {
      await ProceduresService.CreateProcedure(TypeId, ParsedStudentId);
      Toast.Success(I18next.t('Procedures.Requested'));
      Load();
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsSubmitting(false);
    }
  }, [Load, ProcedureTypeId, StudentId]);

  const Issue = useCallback(
    async (Id: number) => {
      SetIsSubmitting(true);

      try {
        await ProceduresService.Issue(Id, null);
        Toast.Success(I18next.t('Procedures.IssuedDone'));
        Load();
      } catch (CaughtError) {
        Toast.FromError(CaughtError);
      } finally {
        SetIsSubmitting(false);
      }
    },
    [Load],
  );

  return {
    CanRequest: Permissions.Can('Procedures.Request'),
    CanIssue: Permissions.Can('Procedures.Issue'),
    Items: Paged.Items,
    TotalCount: Paged.TotalCount,
    Page: Paged.Page,
    PageSize: Paged.PageSize,
    SetPage: Paged.SetPage,
    SetPageSize: Paged.SetPageSize,
    ProcedureTypeId,
    StudentId,
    IsLoading: Paged.IsLoading || IsSubmitting,
    ErrorMessage: Paged.ErrorMessage,
    SetProcedureTypeId,
    SetStudentId,
    Load,
    Create,
    Issue,
  };
}
