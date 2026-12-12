import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { StudyPlan } from '../model/StudyPlan';

// Confirma la operación; si a la malla le faltan créditos lo advierte, pero no es un error.
export function NotifyPlanSaved(Plan: StudyPlan, IncompleteKey: string): void {
  if (Plan.AssignedCredits < Plan.TotalCredits) {
    Toast.Warning(
      I18next.t(IncompleteKey, { Assigned: Plan.AssignedCredits, Total: Plan.TotalCredits }),
    );
    return;
  }

  Toast.Success(I18next.t('StudyPlans.Saved'));
}
