import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../shared/auth/AuthContext';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import { ClassGroupsService } from '../model/ClassGroupsService';
import { ClassGroupFormPage } from './ClassGroupFormPage';
import { ClassGroupListPage } from './ClassGroupListPage';

const Group = {
  Id: 3,
  AcademicTermId: 4,
  SubjectId: 5,
  TeacherId: 6,
  Code: 'G-01',
  Classroom: 'B-202',
  Capacity: 35,
  EnrolledCount: 0,
  Status: 'Open',
  Schedules: [{ DayOfWeek: 2, StartTime: '10:00', EndTime: '12:00' }],
};

const Rows: Record<string, unknown[]> = {
  '/api/v1/academic-terms': [{ Id: 4, Code: '2026-1', Name: 'Enero', Status: 'Planned' }],
  '/api/v1/subjects': [
    { Id: 5, Code: 'MAT', Name: 'Cálculo', IsActive: true },
    { Id: 8, Code: 'OLD', Name: 'Materia vieja', IsActive: false },
  ],
  '/api/v1/teachers': [
    { Id: 6, EmployeeNumber: 'E-1', FullName: 'Rosa Núñez', IsActive: false },
    { Id: 7, EmployeeNumber: 'E-2', FullName: 'Juan Solís', IsActive: true },
    { Id: 9, EmployeeNumber: 'E-3', FullName: 'Docente de baja', IsActive: false },
  ],
  '/api/v1/class-groups': [Group],
};

const GetField = <TElement extends HTMLElement = HTMLInputElement>(Name: string) =>
  document.querySelector<TElement>(`[name="${Name}"]`)!;
const Type = (Name: string, Text: string) =>
  fireEvent.change(GetField(Name), { target: { value: Text } });

async function Save() {
  await act(async () => {
    fireEvent.click(screen.getByText('Guardar'));
  });
}

function RenderPage(Path: string) {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[Path]}>
        <Routes>
          <Route path="/class-groups" element={<ClassGroupListPage />} />
          <Route path="/class-groups/new" element={<ClassGroupFormPage />} />
          <Route path="/class-groups/:Id" element={<ClassGroupFormPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

async function RenderEdit() {
  const Update = vi.spyOn(ClassGroupsService, 'Update').mockResolvedValue(Group);
  RenderPage('/class-groups/3');
  await waitFor(() => {
    expect(GetField('SubjectId').value).toBe('MAT · Cálculo');
  });
  return Update;
}

describe('Grupos', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      if (Path === '/api/v1/class-groups/3') {
        return Group as never;
      }
      const Items = Rows[Path] ?? [];
      return { Items, TotalCount: Items.length } as never;
    });
  });

  it('muestra nombres al editar, aunque el docente ya esté inactivo, y guarda los mismos datos', async () => {
    const Update = await RenderEdit();

    expect(GetField('TeacherId').value).toBe('E-1 · Rosa Núñez');
    expect(GetField<HTMLSelectElement>('AcademicTermId').selectedOptions[0].text).toBe('2026-1 · Enero');
    expect(GetField<HTMLSelectElement>('ScheduleDay-1').selectedOptions[0].text).toBe('Martes');

    await Save();
    const { Id, EnrolledCount, ...Request } = Group;
    expect(EnrolledCount).toBe(0);
    expect(Update).toHaveBeenCalledWith(Id, Request);
  });

  it('no ofrece materias ni docentes inactivos', async () => {
    await RenderEdit();

    fireEvent.focus(GetField('SubjectId'));
    expect(screen.queryByText('OLD · Materia vieja')).toBeNull();
    fireEvent.focus(GetField('TeacherId'));
    expect(screen.queryByText('E-2 · Juan Solís')).not.toBeNull();
    expect(screen.queryByText('E-3 · Docente de baja')).toBeNull();
  });

  it('agrega y quita horarios', async () => {
    const Update = await RenderEdit();

    fireEvent.click(screen.getByText('Agregar horario'));
    fireEvent.change(GetField('ScheduleDay-2'), { target: { value: '4' } });
    Type('ScheduleStart-2', '0800');
    Type('ScheduleEnd-2', '0930');
    fireEvent.click(screen.getByLabelText('Quitar horario 1'));
    await Save();

    expect(Update.mock.calls[0][1].Schedules).toEqual([
      { DayOfWeek: 4, StartTime: '08:00', EndTime: '09:30' },
    ]);
  });

  it('no guarda un horario a medias ni con las horas al revés', async () => {
    const Update = await RenderEdit();

    Type('ScheduleEnd-1', '11:');
    expect(GetField('ScheduleEnd-1').value).toBe('11');
    await Save();
    expect(screen.queryByText('Completa el día y las horas de cada horario')).not.toBeNull();

    Type('ScheduleEnd-1', '0900');
    await Save();
    expect(screen.queryByText('La hora de inicio debe ser anterior a la de fin')).not.toBeNull();
    expect(Update).not.toHaveBeenCalled();

    Type('ScheduleEnd-1', '1130');
    await Save();
    expect(Update.mock.calls[0][1].Schedules[0].EndTime).toBe('11:30');
  });

  it('un grupo nuevo no trae materia, docente ni periodo puestos', async () => {
    const Create = vi.spyOn(ClassGroupsService, 'Create').mockResolvedValue(Group);
    RenderPage('/class-groups/new');
    Type('Code', 'G-02');
    await Save();

    expect(Create).not.toHaveBeenCalled();
    expect(screen.getAllByText('Este campo es obligatorio')).toHaveLength(3);
  });

  it('el listado muestra nombres en lugar de Ids', async () => {
    RenderPage('/class-groups');

    await waitFor(() => {
      expect(screen.queryByText('MAT · Cálculo')).not.toBeNull();
    });
    expect(screen.queryByText('2026-1 · Enero')).not.toBeNull();
    expect(screen.queryByText('E-1 · Rosa Núñez')).not.toBeNull();
  });
});
