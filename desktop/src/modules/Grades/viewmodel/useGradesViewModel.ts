import { useCallback, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../../shared/auth/AuthContext';
import { IsTeacherOnly } from '../../../shared/auth/TeacherScope';
import { usePermissions } from '../../../shared/auth/usePermissions';
import { useCatalogOptions } from '../../../shared/catalogs/useCatalogOptions';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { Grade } from '../model/Grade';
import {
  HasInvalidScore,
  IsChanged,
  ParseScore,
  ScoreFields,
  ToDraft,
  ToRequest,
  WithScore,
  type GradeDraft,
  type ScoreField,
} from '../model/GradeDraft';
import { GradesService } from '../model/GradesService';

export interface GradeSummary {
  Students: number;
  Graded: number;
  Passed: number;
  Failed: number;
  Average: number | null;
}

// ViewModel de captura: una fila por alumno del grupo; solo se envía lo que cambió.
export function useGradesViewModel() {
  const { CurrentUser } = useAuth();
  const Permissions = usePermissions();
  const TeacherOnly = IsTeacherOnly(CurrentUser);
  const Catalogs = useCatalogOptions(TeacherOnly ? ['Groups', 'Teachers'] : ['Groups']);

  const [ClassGroupId, SetClassGroupId] = useState('');
  const [Rows, SetRows] = useState<Grade[]>([]);
  // Solo las filas que se han tocado
  const [Drafts, SetDrafts] = useState<Record<number, GradeDraft>>({});
  const [IsLoading, SetIsLoading] = useState(false);
  const [IsSaving, SetIsSaving] = useState(false);
  const [HasLoaded, SetHasLoaded] = useState(false);
  // Grupo al que se quiere cambiar con capturas sin guardar
  const [PendingGroupId, SetPendingGroupId] = useState<string | null>(null);
  const LastRequest = useRef(0);

  // El docente solo puede abrir sus grupos; los demás los rechaza la API
  const OwnTeacherId = Catalogs.Teachers.find(
    (Teacher) => CurrentUser !== null && Teacher.userId === String(CurrentUser.Id),
  )?.value;
  const Groups = TeacherOnly
    ? Catalogs.Groups.filter((Group) => OwnTeacherId !== undefined && Group.teacherId === OwnTeacherId)
    : Catalogs.Groups;
  const HasNoGroups = TeacherOnly && Catalogs.Groups.length > 0 && Groups.length === 0;

  const IsGroupOpen =
    Groups.find((Group) => Group.value === ClassGroupId)?.status?.toLowerCase() === 'open';
  const CanCapture = Permissions.Can('Grades.Capture');
  const CanEdit = CanCapture && IsGroupOpen;

  const DraftOf = useCallback((Row: Grade): GradeDraft => Drafts[Row.EnrollmentId] ?? ToDraft(Row), [Drafts]);

  const ChangedRows = useMemo(
    () =>
      Rows.filter((Row) => {
        const Draft = Drafts[Row.EnrollmentId];
        return Draft !== undefined && IsChanged(Row, Draft);
      }),
    [Drafts, Rows],
  );

  const Summary = useMemo((): GradeSummary => {
    const Current = Rows.map(DraftOf);
    const Finals = Current.map((Draft) => ParseScore(Draft.FinalScore)).filter(
      (Score): Score is number => typeof Score === 'number',
    );
    return {
      Students: Rows.length,
      Graded: Finals.length,
      Passed: Current.filter((Draft) => Draft.Status === 'Passed').length,
      Failed: Current.filter((Draft) => Draft.Status === 'Failed').length,
      Average: Finals.length === 0 ? null : Finals.reduce((Total, Score) => Total + Score, 0) / Finals.length,
    };
  }, [DraftOf, Rows]);

  const OpenGroup = useCallback(async (NextId: string) => {
    LastRequest.current += 1;
    const Request = LastRequest.current;

    SetClassGroupId(NextId);
    SetPendingGroupId(null);
    SetRows([]);
    SetDrafts({});
    SetHasLoaded(false);

    if (NextId === '') {
      SetIsLoading(false);
      return;
    }

    SetIsLoading(true);

    try {
      const Grades = await GradesService.GetByClassGroup(Number(NextId));
      // Si mientras tanto se eligió otro grupo, esta respuesta ya no aplica
      if (Request === LastRequest.current) {
        SetRows(Grades);
        SetHasLoaded(true);
      }
    } catch (CaughtError) {
      if (Request === LastRequest.current) {
        Toast.FromError(CaughtError);
      }
    } finally {
      if (Request === LastRequest.current) {
        SetIsLoading(false);
      }
    }
  }, []);

  const SelectClassGroup = useCallback(
    (NextId: string) => {
      if (NextId === ClassGroupId) {
        return;
      }

      if (ChangedRows.length > 0) {
        SetPendingGroupId(NextId);
        return;
      }

      void OpenGroup(NextId);
    },
    [ChangedRows.length, ClassGroupId, OpenGroup],
  );

  const Edit = useCallback((Row: Grade, Change: (Draft: GradeDraft) => GradeDraft) => {
    SetDrafts((Previous) => ({
      ...Previous,
      [Row.EnrollmentId]: Change(Previous[Row.EnrollmentId] ?? ToDraft(Row)),
    }));
  }, []);

  const SetScore = useCallback(
    (Row: Grade, Field: ScoreField, Text: string) => {
      Edit(Row, (Draft) => WithScore(Draft, Field, Text));
    },
    [Edit],
  );

  const SetStatus = useCallback(
    (Row: Grade, Status: string) => {
      Edit(Row, (Draft) => ({ ...Draft, Status }));
    },
    [Edit],
  );

  // Pega un bloque copiado de Excel (filas y columnas) a partir de la celda elegida
  const PasteScores = useCallback(
    (RowIndex: number, Field: ScoreField, Text: string) => {
      const FirstColumn = ScoreFields.indexOf(Field);
      const Lines = Text.replace(/\r/g, '').replace(/\n$/, '').split('\n');

      Lines.forEach((Line, Offset) => {
        const Row = Rows[RowIndex + Offset];
        if (Row === undefined || Row.IsReportClosed) {
          return;
        }

        Edit(Row, (Draft) =>
          Line.split('\t').reduce((Current, Cell, Column) => {
            const Target = ScoreFields[FirstColumn + Column];
            return Target === undefined ? Current : WithScore(Current, Target, Cell.trim());
          }, Draft),
        );
      });
    },
    [Edit, Rows],
  );

  const Save = useCallback(async () => {
    if (ChangedRows.length === 0) {
      return;
    }

    if (ChangedRows.some((Row) => HasInvalidScore(DraftOf(Row)))) {
      Toast.Error(I18next.t('Grades.InvalidScores'));
      return;
    }

    SetIsSaving(true);

    try {
      SetRows(
        await GradesService.Save(
          Number(ClassGroupId),
          ChangedRows.map((Row) => ToRequest(Row, DraftOf(Row))),
        ),
      );
      SetDrafts({});
      Toast.Success(I18next.t('Grades.Saved'));
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsSaving(false);
    }
  }, [ChangedRows, ClassGroupId, DraftOf]);

  return {
    Groups,
    HasNoGroups,
    IsTeacherLinked: OwnTeacherId !== undefined,
    ClassGroupId,
    Rows,
    Summary,
    ChangedCount: ChangedRows.length,
    IsLoading,
    IsSaving,
    HasLoaded,
    CanCapture,
    CanEdit,
    IsConfirmingChange: PendingGroupId !== null,
    DraftOf,
    SelectClassGroup,
    SetScore,
    SetStatus,
    PasteScores,
    Save,
    Discard: () => SetDrafts({}),
    ConfirmChange: () => {
      if (PendingGroupId !== null) {
        void OpenGroup(PendingGroupId);
      }
    },
    CancelChange: () => SetPendingGroupId(null),
  };
}
