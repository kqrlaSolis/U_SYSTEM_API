import { useCallback, useState } from 'react';
import { usePermissions } from '../../../shared/auth/usePermissions';
import { HttpClient } from '../../../shared/http/HttpClient';
import I18next from '../../../shared/i18n/Config';
import { Toast } from '../../../shared/notifications/Toast';
import { TrackingService } from '../../Tracking/model/TrackingService';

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
  const [StudentId, SetStudentId] = useState('1');
  const [Proposal, SetProposal] = useState<ReEnrollmentProposal | null>(null);
  const [TermId, SetTermId] = useState('');
  const [GroupIds, SetGroupIds] = useState('');
  const [IsLoading, SetIsLoading] = useState(false);

  const Propose = useCallback(async () => {
    const ParsedId = Number(StudentId);
    if (!Number.isFinite(ParsedId) || ParsedId <= 0) {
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
    const GroupList = GroupIds
      .split(',')
      .map((Item) => Number(Item.trim()))
      .filter((Item) => Number.isFinite(Item) && Item > 0);

    if (Proposal === null || !Number.isFinite(ParsedTerm) || ParsedTerm <= 0 || GroupList.length === 0) {
      Toast.Error(I18next.t('ReEnrollments.MissingData'));
      return;
    }

    SetIsLoading(true);

    try {
      await HttpClient.Post<unknown>(ProposalPath(ParsedId), {
        StudentId: ParsedId,
        AcademicTermId: ParsedTerm,
        CareerId: 1,
        Notes: 'Reinscripción',
        ClassGroupIds: GroupList,
      });
      Toast.Success(I18next.t('ReEnrollments.Created'));
      await TrackingService.GetProgress(ParsedId);
    } catch (CaughtError) {
      Toast.FromError(CaughtError);
    } finally {
      SetIsLoading(false);
    }
  }, [GroupIds, Proposal, StudentId, TermId]);

  return {
    CanCreate: Permissions.Can('ReEnrollments.Create'),
    StudentId,
    Proposal,
    TermId,
    GroupIds,
    IsLoading,
    SetStudentId,
    SetTermId,
    SetGroupIds,
    Propose,
    Create,
  };
}
