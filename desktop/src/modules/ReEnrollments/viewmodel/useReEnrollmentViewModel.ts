import { useCallback, useState } from 'react';
import { usePermissions } from '../../../shared/auth/usePermissions';
import { useCatalogOptions } from '../../../shared/catalogs/useCatalogOptions';
import { HttpClient } from '../../../shared/http/HttpClient';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';

export interface EligibleSubject {
  SubjectId: number;
  Code: string;
  Name: string;
  Credits: number;
  TermNumber: number;
  BlockedReason: string | null;
  IsEligible: boolean;
}

export interface ReEnrollmentProposal {
  StudentId: number;
  StudentNumber: string;
  FullName: string;
  StudyPlanId: number;
  NextTermNumber: number;
  Subjects: EligibleSubject[];
}

const ProposalPath = (StudentId: number) => `/api/v1/students/${StudentId}/re-enrollment-proposal`;

// ViewModel de reinscripción: propone materias elegibles y crea la reinscripción.
export function useReEnrollmentViewModel() {
  const Permissions = usePermissions();
  const [StudentId, SetStudentId] = useState('');
  const [Proposal, SetProposal] = useState<ReEnrollmentProposal | null>(null);
  const [TermId, SetTermId] = useState('');
  const [GroupIds, SetGroupIds] = useState<string[]>([]);
  const [IsLoading, SetIsLoading] = useState(false);
  const Catalogs = useCatalogOptions(['Students', 'Terms', 'OpenGroups']);
  const CareerId = Catalogs.Students.find((Student) => Student.value === StudentId)?.careerId;

  // Al cambiar de alumno la propuesta y los grupos del anterior ya no aplican
  const SelectStudent = useCallback((NextId: string) => {
    SetStudentId(NextId);
    SetProposal(null);
    SetGroupIds([]);
  }, []);

  const SelectTerm = useCallback((NextId: string) => {
    SetTermId(NextId);
    SetGroupIds([]);
  }, []);

  const Propose = useCallback(async () => {
    const ParsedId = Number(StudentId);
    if (!Number.isFinite(ParsedId) || ParsedId <= 0) {
      Toast.Error(I18next.t('Tracking.InvalidStudent'));
      return;
    }

    SetIsLoading(true);

    try {
      const Result = await HttpClient.Get<ReEnrollmentProposal>(ProposalPath(ParsedId));
      SetProposal(Result);
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [StudentId]);

  const Create = useCallback(async () => {
    const ParsedId = Number(StudentId);
    const ParsedTerm = Number(TermId);

    if (Proposal === null || CareerId === undefined || ParsedTerm <= 0 || GroupIds.length === 0) {
      Toast.Error(I18next.t('ReEnrollments.MissingData'));
      return;
    }

    SetIsLoading(true);

    try {
      await HttpClient.Post<unknown>(ProposalPath(ParsedId), {
        StudentId: ParsedId,
        AcademicTermId: ParsedTerm,
        CareerId: Number(CareerId),
        Notes: 'Reinscripción',
        ClassGroupIds: GroupIds.map(Number),
      });
      Toast.Success(I18next.t('ReEnrollments.Created'));
      SetTermId('');
      SetGroupIds([]);
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [CareerId, GroupIds, Proposal, StudentId, TermId]);

  return {
    CanCreate: Permissions.Can('ReEnrollments.Create'),
    Students: Catalogs.Students,
    Terms: Catalogs.Terms,
    // Solo grupos abiertos y con cupo del periodo elegido
    Groups: Catalogs.OpenGroups.filter((Group) => Group.academicTermId === TermId),
    StudentId,
    Proposal,
    TermId,
    GroupIds,
    IsLoading,
    SelectStudent,
    SelectTerm,
    SetGroupIds,
    Propose,
    Create,
  };
}
