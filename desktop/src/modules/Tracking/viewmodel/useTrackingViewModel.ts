import { useCallback, useState } from 'react';
import { useCatalogOptions } from '../../../shared/catalogs/useCatalogOptions';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import type { AcademicProgress, Transcript } from '../model/Tracking';
import { TrackingService } from '../model/TrackingService';

// ViewModel de seguimiento: carga kardex y avance de un alumno.
export function useTrackingViewModel() {
  const [StudentId, SetStudentId] = useState('');
  const [Transcript, SetTranscript] = useState<Transcript | null>(null);
  const [Progress, SetProgress] = useState<AcademicProgress | null>(null);
  const [IsLoading, SetIsLoading] = useState(false);
  const Catalogs = useCatalogOptions(['Students', 'Terms']);

  // Al cambiar de alumno se quita lo del anterior, para no confundir un kardex con otro
  const SelectStudent = useCallback((NextId: string) => {
    SetStudentId(NextId);
    SetTranscript(null);
    SetProgress(null);
  }, []);

  const Load = useCallback(async () => {
    const ParsedId = Number(StudentId);

    if (!Number.isFinite(ParsedId) || ParsedId <= 0) {
      Toast.Error(I18next.t('Tracking.InvalidStudent'));
      return;
    }

    SetIsLoading(true);

    try {
      const [TranscriptResult, ProgressResult] = await Promise.all([
        TrackingService.GetTranscript(ParsedId),
        TrackingService.GetProgress(ParsedId),
      ]);
      SetTranscript(TranscriptResult);
      SetProgress(ProgressResult);
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [StudentId]);

  return {
    Students: Catalogs.Students,
    Terms: Catalogs.Terms,
    StudentId,
    Transcript,
    Progress,
    IsLoading,
    SelectStudent,
    Load,
  };
}
