import { useCallback, useState } from 'react';
import { usePermissions } from '../../../shared/auth/usePermissions';
import { DefaultPageSize, usePagedQuery } from '../../../shared/http/usePagedQuery';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { Charge } from '../model/PaymentConcept';
import { PaymentsService } from '../model/PaymentsService';

// ViewModel de cargos: listado, alta y cancelación.
export function useChargeListViewModel() {
  const Permissions = usePermissions();
  // Listado paginado en el servidor; las acciones (alta, cancelar/emitir) recargan la página actual
  const Paged = usePagedQuery<Charge>({
    FetchPage: PaymentsService.GetCharges,
    PageSize: DefaultPageSize,
  });
  const [StudentId, SetStudentId] = useState('1');
  const [AcademicTermId, SetAcademicTermId] = useState('1');
  const [ConceptId, SetConceptId] = useState('');
  const [Amount, SetAmount] = useState('0');
  const [Discount, SetDiscount] = useState('0');
  const [Surcharge, SetSurcharge] = useState('0');
  const [DueDate, SetDueDate] = useState('');
  const [IsSubmitting, SetIsSubmitting] = useState(false);
  const Load = Paged.Reload;

  const Create = useCallback(async () => {
    const ParsedConceptId = Number(ConceptId);

    if (!Number.isFinite(ParsedConceptId) || ParsedConceptId <= 0 || DueDate.trim() === '') {
      return;
    }

    SetIsSubmitting(true);

    try {
      await PaymentsService.CreateCharge({
        StudentId: Number(StudentId),
        AcademicTermId: Number(AcademicTermId),
        PaymentConceptId: ParsedConceptId,
        Amount: Number(Amount === '' ? '0' : Amount),
        Discount: Number(Discount === '' ? '0' : Discount),
        Surcharge: Number(Surcharge === '' ? '0' : Surcharge),
        DueDate,
      });
      Toast.Success(I18next.t('Payments.ChargeCreated'));
      Load();
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsSubmitting(false);
    }
  }, [AcademicTermId, Amount, ConceptId, Discount, DueDate, StudentId, Surcharge, Load]);

  const Cancel = useCallback(
    async (Id: number) => {
      SetIsSubmitting(true);

      try {
        await PaymentsService.CancelCharge(Id);
        Toast.Success(I18next.t('Payments.ChargeCancelled'));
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
    CanRegister: Permissions.Can('Payments.Register'),
    CanCancel: Permissions.Can('Payments.Cancel'),
    Items: Paged.Items,
    TotalCount: Paged.TotalCount,
    Page: Paged.Page,
    PageSize: Paged.PageSize,
    SetPage: Paged.SetPage,
    SetPageSize: Paged.SetPageSize,
    StudentId,
    AcademicTermId,
    ConceptId,
    Amount,
    Discount,
    Surcharge,
    DueDate,
    IsLoading: Paged.IsLoading || IsSubmitting,
    ErrorMessage: Paged.ErrorMessage,
    SetStudentId,
    SetAcademicTermId,
    SetConceptId,
    SetAmount,
    SetDiscount,
    SetSurcharge,
    SetDueDate,
    Load,
    Create,
    Cancel,
  };
}
