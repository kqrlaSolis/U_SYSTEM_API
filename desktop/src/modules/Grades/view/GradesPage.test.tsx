import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetVisibleModules } from '../../../app/layout/NavigationModules';
import type { AuthUser } from '../../../shared/auth/AuthResponse';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import '../../../shared/i18n/Config';
import type { Grade } from '../model/Grade';
import { useGradesViewModel } from '../viewmodel/useGradesViewModel';
import { GradeTable } from './GradeTable';

const Mocks = vi.hoisted(() => ({ CurrentUser: null as AuthUser | null }));

vi.mock('../../../shared/auth/AuthContext', () => ({
  useAuth: () => ({ CurrentUser: Mocks.CurrentUser }),
}));

const BuildUser = (...Roles: string[]): AuthUser => ({
  Id: 70,
  Username: 'demo',
  FullName: 'Persona Demo',
  Email: 'demo@usystem.local',
  Roles,
  Permissions: ['Grades.View', 'Grades.Capture', 'Teachers.View'],
});

const BuildGrade = (EnrollmentId: number, Changes: Partial<Grade> = {}): Grade => ({
  Id: 0, EnrollmentId, StudentNumber: `A${EnrollmentId}`, FullName: `Alumno ${EnrollmentId}`, ClassGroupId: 1,
  Partial1: null, Partial2: null, Partial3: null, Ordinary: null, FinalScore: null,
  AttemptNumber: 1, EvaluationType: 'Ordinary', Status: 'InProgress', IsReportClosed: false,
  ...Changes,
});

const Group = (Id: number, TeacherId: number, Status = 'Open') => ({
  Id, AcademicTermId: 4, SubjectId: 5, TeacherId, Code: `G-${Id}`, EnrolledCount: 2, Capacity: 30, Status,
});

const Lists: Record<string, unknown[]> = {
  '/api/v1/class-groups': [Group(1, 7), Group(2, 8), Group(3, 7, 'Closed')],
  '/api/v1/teachers': [{ Id: 7, EmployeeNumber: 'D7', FullName: 'Demo', UserId: 70, IsActive: true }],
};

const Open = async (GroupId = '1') => {
  const { result: Result } = renderHook(() => useGradesViewModel());
  await waitFor(() => expect(Result.current.Groups.length).toBeGreaterThan(0));
  act(() => Result.current.SelectClassGroup(GroupId));
  await waitFor(() => expect(Result.current.HasLoaded).toBe(true));
  return Result;
};

describe('Calificaciones', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    Mocks.CurrentUser = BuildUser('Administrator');
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      if (Path.endsWith('/grades')) {
        return [BuildGrade(10), BuildGrade(11, { Partial1: 8 })] as never;
      }
      const Items = Lists[Path] ?? [];
      return { Items, TotalCount: Items.length } as never;
    });
  });

  it('guarda solo a los alumnos que cambiaron y la final propone el estatus', async () => {
    const Put = vi.spyOn(HttpClient, 'Put').mockResolvedValue([BuildGrade(10, { FinalScore: 6.5 })] as never);
    const Result = await Open();

    act(() => Result.current.SetScore(Result.current.Rows[0], 'FinalScore', '6,5'));
    expect(Result.current.ChangedCount).toBe(1);
    expect(Result.current.Summary).toMatchObject({ Graded: 1, Failed: 1, Average: 6.5 });

    await act(() => Result.current.Save());
    expect(Put).toHaveBeenCalledWith('/api/v1/class-groups/1/grades', {
      Grades: [
        { EnrollmentId: 10, Partial1: null, Partial2: null, Partial3: null, Ordinary: null, FinalScore: 6.5, Status: 'Failed' },
      ],
    });
    expect(Result.current.ChangedCount).toBe(0);
  });

  it('con solo un parcial guarda y deja vacías las demás, aunque la API omita los campos sin valor', async () => {
    const Bare = {
      ...BuildGrade(10), Partial1: undefined, Partial2: undefined, Partial3: undefined, Ordinary: undefined, FinalScore: undefined,
    };
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      const Items = Lists[Path] ?? [];
      return (Path.endsWith('/grades') ? [Bare] : { Items, TotalCount: Items.length }) as never;
    });
    const Put = vi.spyOn(HttpClient, 'Put').mockResolvedValue([{ ...Bare, Partial1: 10 }] as never);
    const Result = await Open();

    expect(Result.current.DraftOf(Result.current.Rows[0])).toMatchObject({ Partial1: '', FinalScore: '' });
    act(() => Result.current.SetScore(Result.current.Rows[0], 'Partial1', '10'));
    await act(() => Result.current.Save());

    expect(Put).toHaveBeenCalledWith('/api/v1/class-groups/1/grades', {
      Grades: [
        { EnrollmentId: 10, Partial1: 10, Partial2: null, Partial3: null, Ordinary: null, FinalScore: null, Status: 'InProgress' },
      ],
    });
    expect(Result.current.DraftOf(Result.current.Rows[0])).toMatchObject({ Partial1: '10', Partial2: '', FinalScore: '' });
    expect(Result.current.ChangedCount).toBe(0);
  });

  it('la final no pisa "Sin derecho" y regresar al valor original deja de contar como cambio', async () => {
    const Result = await Open();

    act(() => Result.current.SetStatus(Result.current.Rows[0], 'NoRight'));
    act(() => Result.current.SetScore(Result.current.Rows[0], 'FinalScore', '9'));
    expect(Result.current.DraftOf(Result.current.Rows[0]).Status).toBe('NoRight');

    act(() => Result.current.Discard());
    act(() => Result.current.SetScore(Result.current.Rows[1], 'Partial1', '9'));
    act(() => Result.current.SetScore(Result.current.Rows[1], 'Partial1', '8.0'));
    expect(Result.current.ChangedCount).toBe(0);
  });

  it('no guarda con calificaciones fuera de 0 a 10', async () => {
    const Put = vi.spyOn(HttpClient, 'Put');
    const Result = await Open();

    act(() => Result.current.SetScore(Result.current.Rows[0], 'Partial1', '11'));
    await act(() => Result.current.Save());

    expect(Put).not.toHaveBeenCalled();
    expect(Result.current.ChangedCount).toBe(1);
  });

  it('pega un bloque de Excel a partir de la celda elegida', async () => {
    const Result = await Open();

    act(() => Result.current.PasteScores(0, 'Partial2', '7\t8\r\n9\t10\r\n5\t5\r\n'));

    expect(Result.current.DraftOf(Result.current.Rows[0])).toMatchObject({ Partial2: '7', Partial3: '8' });
    expect(Result.current.DraftOf(Result.current.Rows[1])).toMatchObject({ Partial1: '8', Partial2: '9', Partial3: '10' });
  });

  it('pide confirmar antes de cambiar de grupo con capturas sin guardar', async () => {
    const Result = await Open();
    act(() => Result.current.SetScore(Result.current.Rows[0], 'Partial1', '9'));

    act(() => Result.current.SelectClassGroup('2'));
    expect(Result.current.IsConfirmingChange).toBe(true);
    expect(Result.current.ClassGroupId).toBe('1');

    act(() => Result.current.CancelChange());
    expect(Result.current.ChangedCount).toBe(1);

    act(() => Result.current.SelectClassGroup('2'));
    await act(async () => Result.current.ConfirmChange());
    expect(Result.current.ClassGroupId).toBe('2');
    expect(Result.current.ChangedCount).toBe(0);
  });

  it('el docente solo ve sus grupos y en los cerrados no captura', async () => {
    Mocks.CurrentUser = BuildUser('Teacher');
    const Result = await Open('3');

    expect(Result.current.Groups.map((Option) => Option.value)).toEqual(['1', '3']);
    expect(Result.current.CanEdit).toBe(false);
  });

  it('avisa cuando el usuario docente no está ligado a su ficha', async () => {
    Mocks.CurrentUser = { ...BuildUser('Teacher'), Id: 99 };
    const { result: Result } = renderHook(() => useGradesViewModel());

    await waitFor(() => expect(Result.current.HasNoGroups).toBe(true));
    expect(Result.current.IsTeacherLinked).toBe(false);
  });

  it('Docentes no sale en el menú de quien solo es docente', () => {
    const Ids = (User: AuthUser) => GetVisibleModules(User).map((Module) => Module.Id);

    expect(Ids(BuildUser('Teacher'))).not.toContain('teachers');
    expect(Ids(BuildUser('Teacher'))).toContain('grades');
    expect(Ids(BuildUser('Teacher', 'ProgramCoordinator'))).toContain('teachers');
    expect(Ids(BuildUser('Administrator'))).toContain('teachers');
  });

  it('Enter baja al siguiente alumno saltando actas cerradas y marca lo inválido', () => {
    const Rows = [BuildGrade(1, { Partial1: 12 }), BuildGrade(2, { IsReportClosed: true }), BuildGrade(3)];
    render(
      <GradeTable
        Rows={Rows}
        IsReadOnly={false}
        DraftOf={(Row) => ({
          Partial1: String(Row.Partial1 ?? ''), Partial2: '', Partial3: '', Ordinary: '', FinalScore: '', Status: 'InProgress',
        })}
        OnScore={vi.fn()}
        OnStatus={vi.fn()}
        OnPaste={vi.fn()}
      />,
    );
    const Cell = (Id: number) => screen.getByRole<HTMLInputElement>('textbox', { name: `Parcial 1 · Alumno ${Id}` });

    expect(Cell(1).getAttribute('aria-invalid')).toBe('true');
    expect(Cell(2).disabled).toBe(true);
    Cell(1).focus();
    fireEvent.keyDown(Cell(1), { key: 'Enter' });
    expect(document.activeElement).toBe(Cell(3));
  });
});
