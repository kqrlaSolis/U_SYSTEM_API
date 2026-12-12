import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../shared/auth/AuthContext';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import { useTrackingViewModel } from '../../Tracking/viewmodel/useTrackingViewModel';
import { useReEnrollmentViewModel } from './useReEnrollmentViewModel';

const Group = (Id: number, AcademicTermId: number, Status = 'Open') => ({
  Id, AcademicTermId, SubjectId: 5, Code: `G-${Id}`, EnrolledCount: 1, Capacity: 30, Status,
});

const Rows: Record<string, unknown[]> = {
  '/api/v1/academic-terms': [{ Id: 4, Code: '2026-1', Name: 'Enero', Status: 'Open' }],
  '/api/v1/subjects': [{ Id: 5, Code: 'MAT', Name: 'Cálculo', IsActive: true }],
  '/api/v1/students': [
    { Id: 7, StudentNumber: 'A001', FullName: 'Ana García', Curp: 'X', CareerId: 1, StudyPlanId: 10 },
    { Id: 8, StudentNumber: 'A002', FullName: 'Luis Pérez', Curp: 'Y', CareerId: 2, StudyPlanId: 20 },
  ],
  '/api/v1/class-groups': [Group(1, 4), Group(2, 4, 'Closed'), Group(3, 9)],
};

const Wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

describe('Pantallas por alumno', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      if (/students\/\d+/.test(Path)) {
        return { Subjects: [], Entries: [] } as never;
      }
      const Items = Rows[Path] ?? [];
      return { Items, TotalCount: Items.length } as never;
    });
  });

  it('reinscribe en la carrera del alumno y solo ofrece grupos abiertos del periodo', async () => {
    const Post = vi.spyOn(HttpClient, 'Post').mockResolvedValue({} as never);
    const { result: Result } = renderHook(() => useReEnrollmentViewModel(), { wrapper: Wrapper });
    await waitFor(() => expect(Result.current.Students).toHaveLength(2));

    expect(Result.current.StudentId).toBe('');
    act(() => Result.current.SelectStudent('8'));
    await act(() => Result.current.Propose());
    act(() => Result.current.SelectTerm('4'));
    expect(Result.current.Groups.map((Option) => Option.label)).toEqual(['2026-1 · G-1 · Cálculo (1/30)']);

    act(() => Result.current.SetGroupIds(['1']));
    await act(() => Result.current.Create());

    expect(Post).toHaveBeenCalledWith(
      '/api/v1/students/8/re-enrollment-proposal',
      expect.objectContaining({ StudentId: 8, AcademicTermId: 4, CareerId: 2, ClassGroupIds: [1] }),
    );
  });

  it('al cambiar de alumno quita la propuesta y no deja crear con la anterior', async () => {
    const Post = vi.spyOn(HttpClient, 'Post').mockResolvedValue({} as never);
    const { result: Result } = renderHook(() => useReEnrollmentViewModel(), { wrapper: Wrapper });
    await waitFor(() => expect(Result.current.Students).toHaveLength(2));

    act(() => Result.current.SelectStudent('8'));
    await act(() => Result.current.Propose());
    act(() => Result.current.SelectTerm('4'));
    act(() => Result.current.SelectStudent('7'));
    act(() => Result.current.SetGroupIds(['1']));
    await act(() => Result.current.Create());

    expect(Result.current.Proposal).toBeNull();
    expect(Post).not.toHaveBeenCalled();
  });

  it('seguimiento quita el kardex al cambiar de alumno', async () => {
    const { result: Result } = renderHook(() => useTrackingViewModel());
    act(() => Result.current.SelectStudent('7'));
    await act(() => Result.current.Load());
    expect(Result.current.Transcript).not.toBeNull();

    act(() => Result.current.SelectStudent('8'));
    expect(Result.current.Transcript).toBeNull();
    expect(Result.current.Progress).toBeNull();
  });
});
