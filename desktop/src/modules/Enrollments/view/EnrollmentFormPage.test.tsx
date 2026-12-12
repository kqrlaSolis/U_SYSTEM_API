import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../shared/auth/AuthContext';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import { EnrollmentsService } from '../model/EnrollmentsService';
import { EnrollmentFormPage } from './EnrollmentFormPage';

const Rows: Record<string, unknown[]> = {
  '/api/v1/careers': [
    { Id: 1, Code: 'ISC', Name: 'Sistemas' },
    { Id: 2, Code: 'DER', Name: 'Derecho' },
  ],
  '/api/v1/academic-terms': [{ Id: 4, Code: '2026-1', Name: 'Enero', Status: 'Open' }],
  '/api/v1/study-plans': [
    { Id: 10, Code: 'ISC-24', Version: 1, CareerId: 1 },
    { Id: 20, Code: 'DER-20', Version: 2, CareerId: 2 },
  ],
  '/api/v1/students': [
    { Id: 7, StudentNumber: 'A001', FullName: 'Ana García López', Curp: 'GALA000101MBCRPN01', CareerId: 1, StudyPlanId: 10 },
    { Id: 8, StudentNumber: 'A002', FullName: 'Luis Pérez Ruiz', Curp: 'PERL000202HBCRZS02', CareerId: 2, StudyPlanId: 20 },
  ],
  '/api/v1/class-groups': [],
};

const GetInput = () => document.querySelector<HTMLInputElement>('input[name="StudentId"]')!;
const GetSelect = (Name: string) => document.querySelector<HTMLSelectElement>(`select[name="${Name}"]`)!;

// ITSearchSelect avisa de lo escrito después de 500 ms
async function Search(Text: string) {
  fireEvent.focus(GetInput());
  fireEvent.change(GetInput(), { target: { value: Text } });
  await act(async () => {
    await new Promise((Resolve) => {
      setTimeout(Resolve, 600);
    });
  });
}

async function RenderPage(Path: string) {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[Path]}>
        <Routes>
          <Route path="/enrollments/new" element={<EnrollmentFormPage />} />
          <Route path="/enrollments/:Id" element={<EnrollmentFormPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
  await waitFor(() => {
    expect(GetSelect('CareerId').querySelector('option[value="2"]')).not.toBeNull();
  });
}

describe('EnrollmentFormPage', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      const Items = Rows[Path] ?? [];
      return { Items, TotalCount: Items.length } as never;
    });
  });

  it.each(['garcia ana', 'A001', 'gala0001'])('encuentra al alumno con "%s"', async (Text) => {
    await RenderPage('/enrollments/new');
    await Search(Text);

    expect(screen.queryByText('A001 · Ana García López')).not.toBeNull();
    expect(screen.queryByText('A002 · Luis Pérez Ruiz')).toBeNull();
  });

  it('llena carrera y plan con los del alumno, y los vacía al quitarlo', async () => {
    await RenderPage('/enrollments/new');
    await Search('perez');
    fireEvent.click(screen.getByText('A002 · Luis Pérez Ruiz'));

    expect(GetSelect('CareerId').value).toBe('2');
    expect(GetSelect('StudyPlanId').value).toBe('20');
    expect(GetSelect('CareerId').disabled).toBe(true);
    expect(GetSelect('StudyPlanId').disabled).toBe(true);

    const ClearButton = GetInput().parentElement!.querySelector('button')!;
    fireEvent.mouseDown(ClearButton);
    expect(GetSelect('CareerId').value).toBe('');
    expect(GetSelect('StudyPlanId').value).toBe('');
  });

  it('muestra el alumno y su plan al abrir una inscripción existente', async () => {
    vi.spyOn(EnrollmentsService, 'GetById').mockResolvedValue({
      Id: 3,
      StudentId: 7,
      AcademicTermId: 4,
      CareerId: 1,
      Type: 'Enrollment',
      Status: 'Draft',
      Notes: null,
      ClassGroupIds: [],
    });
    await RenderPage('/enrollments/3');

    await waitFor(() => {
      expect(GetInput().value).toBe('A001 · Ana García López');
    });
    expect(GetSelect('StudyPlanId').value).toBe('10');
  });
});
