import { useCallback, useState } from 'react';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { Grade, GradeItemRequest } from '../model/Grade';
import { GradesService } from '../model/GradesService';

// ViewModel de captura: carga el grupo y guarda la captura masiva en formato CSV.
export function useGradesViewModel() {
  const [ClassGroupId, SetClassGroupId] = useState('1');
  const [Items, SetItems] = useState<Grade[]>([]);
  const [Csv, SetCsv] = useState('');
  const [IsLoading, SetIsLoading] = useState(false);

  const Load = useCallback(async () => {
    const GroupId = Number(ClassGroupId);
    if (!Number.isFinite(GroupId) || GroupId <= 0) {
      return;
    }

    SetIsLoading(true);

    try {
      const Grades = await GradesService.GetByClassGroup(GroupId);
      SetItems(Grades);
      SetCsv(
        Grades.map(
          (Grade) =>
            `${Grade.EnrollmentId};${Grade.Partial1 ?? ''};${Grade.Partial2 ?? ''};${Grade.Partial3 ?? ''};${Grade.Ordinary ?? ''};${Grade.FinalScore ?? ''};${Grade.Status}`,
        ).join('\n'),
      );
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [ClassGroupId]);

  const Save = useCallback(async () => {
    const GroupId = Number(ClassGroupId);
    if (!Number.isFinite(GroupId) || GroupId <= 0) {
      return;
    }

    const Grades: GradeItemRequest[] = Csv
      .split('\n')
      .map((Line) => Line.trim())
      .filter((Line) => Line.length > 0)
      .map((Line) => {
        const [EnrollmentId, P1, P2, P3, Ordinary, Final, Status] = Line.split(';').map((Cell) => Cell.trim());
        const ToNumber = (Value: string | undefined) => (Value === undefined || Value === '' ? null : Number(Value));
        return {
          EnrollmentId: Number(EnrollmentId),
          Partial1: ToNumber(P1),
          Partial2: ToNumber(P2),
          Partial3: ToNumber(P3),
          Ordinary: ToNumber(Ordinary),
          FinalScore: ToNumber(Final),
          Status: Status ?? 'InProgress',
        };
      })
      .filter((Item) => Number.isFinite(Item.EnrollmentId) && Item.EnrollmentId > 0);

    if (Grades.length === 0) {
      Toast.Error(I18next.t('Grades.EmptyCapture'));
      return;
    }

    SetIsLoading(true);

    try {
      await GradesService.Save(GroupId, Grades);
      Toast.Success(I18next.t('Grades.Saved'));
      await Load();
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [ClassGroupId, Csv, Load]);

  return {
    ClassGroupId,
    Items,
    Csv,
    IsLoading,
    SetClassGroupId,
    SetCsv,
    Load,
    Save,
  };
}
