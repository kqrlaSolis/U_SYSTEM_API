import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast } from '../../../shared/notifications/Toast';
import { CareersService } from '../../Careers/model/CareersService';
import { SubjectsService } from '../../Subjects/model/SubjectsService';
import type { StudyPlan } from '../model/StudyPlan';
import { StudyPlansService } from '../model/StudyPlansService';
import { useStudyPlanFormViewModel } from './useStudyPlanFormViewModel';

const Wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;

const BuildPlan = (AssignedCredits: number): StudyPlan => ({
  Id: 5,
  CareerId: 1,
  CareerName: 'Administración',
  Code: 'LAE-2026',
  Version: '1',
  StartDate: '2026-01-01',
  EndDate: null,
  TotalCredits: 1000,
  AssignedCredits,
  IsCurrent: false,
  Subjects: [],
  Prerequisites: [],
});

const EmptyPage = { Items: [], TotalCount: 0, Page: 1, PageSize: 100 };

async function SaveCurriculum(AssignedCredits: number) {
  vi.spyOn(StudyPlansService, 'ReplaceSubjects').mockResolvedValue(BuildPlan(AssignedCredits));
  const RenderedHook = renderHook(() => useStudyPlanFormViewModel(5), { wrapper: Wrapper });
  await waitFor(() => {
    expect(RenderedHook.result.current.IsLoading).toBe(false);
  });
  await act(async () => {
    await RenderedHook.result.current.SaveSubjects();
  });
}

describe('useStudyPlanFormViewModel', () => {
  beforeEach(() => {
    Toast.Clear();
    vi.spyOn(CareersService, 'GetPaged').mockResolvedValue(EmptyPage);
    vi.spyOn(SubjectsService, 'GetPaged').mockResolvedValue(EmptyPage);
    vi.spyOn(StudyPlansService, 'GetById').mockResolvedValue(BuildPlan(0));
  });

  it('avisa que la malla quedó incompleta al guardarla con créditos faltantes', async () => {
    await SaveCurriculum(16);

    expect(Toast.GetSnapshot()).toMatchObject({
      Type: 'warning',
      Message: 'La malla se guardó, pero quedó incompleta: 16 de 1000 créditos.',
    });
  });

  it('avisa, sin error, al marcar vigente un plan incompleto', async () => {
    vi.spyOn(StudyPlansService, 'SetCurrent').mockResolvedValue({ ...BuildPlan(16), IsCurrent: true });
    const RenderedHook = renderHook(() => useStudyPlanFormViewModel(5), { wrapper: Wrapper });
    await waitFor(() => {
      expect(RenderedHook.result.current.IsLoading).toBe(false);
    });
    await act(async () => {
      await RenderedHook.result.current.SetCurrent();
    });

    expect(RenderedHook.result.current.Plan?.IsCurrent).toBe(true);
    expect(Toast.GetSnapshot()).toMatchObject({
      Type: 'warning',
      Message: 'El plan quedó vigente, pero su malla está incompleta: 16 de 1000 créditos.',
    });
  });

  it('confirma sin advertencia cuando la malla cubre los créditos', async () => {
    await SaveCurriculum(1000);

    expect(Toast.GetSnapshot()).toMatchObject({ Type: 'success' });
  });
});
