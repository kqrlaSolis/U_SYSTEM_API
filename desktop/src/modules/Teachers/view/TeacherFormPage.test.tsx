import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../../shared/auth/AuthResponse';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import '../../../shared/i18n/Config';
import { TeacherConfig } from '../model/TeacherConfig';
import { TeacherFormPage } from './TeacherFormPage';

const Mocks = vi.hoisted(() => ({ Permissions: [] as string[] }));

vi.mock('../../../shared/auth/AuthContext', () => ({
  useAuth: () => ({ CurrentUser: { Permissions: Mocks.Permissions } as unknown as AuthUser }),
}));

const Teacher = {
  Id: 7, EmployeeNumber: 'D7', FirstName: 'Asael', PaternalLastName: 'Demo', MaternalLastName: null,
  FullName: 'Asael Demo', Email: 'd7@usystem.local', Phone: null, Specialty: null, UserId: 70, IsActive: true,
};
const Users = [
  { Id: 70, Username: 'asael', FullName: 'Asael Demo', IsActive: true, Roles: ['Teacher'] },
  { Id: 71, Username: 'caja', FullName: 'Caja Demo', IsActive: true, Roles: ['Cashier'] },
];

const RenderForm = () =>
  render(
    <MemoryRouter initialEntries={['/teachers/7']}>
      <Routes>
        <Route path="teachers/:Id" element={<TeacherFormPage />} />
        <Route path="teachers" element={<p>Lista</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('Docente y su cuenta de usuario', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) =>
      (Path.endsWith('/teachers/7') ? Teacher : { Items: Users, TotalCount: Users.length }) as never,
    );
  });

  it.each([
    ['con permiso de ver usuarios', ['Teachers.Edit', 'Users.View'], true],
    ['sin permiso de ver usuarios', ['Teachers.Edit'], false],
  ])('editar %s conserva la cuenta ligada', async (_Name, Permissions, IsFieldVisible) => {
    Mocks.Permissions = Permissions;
    const Put = vi.spyOn(HttpClient, 'Put').mockResolvedValue(Teacher as never);
    RenderForm();

    await screen.findByDisplayValue('D7');
    if (IsFieldVisible) {
      await screen.findByDisplayValue('asael · Asael Demo');
    } else {
      expect(screen.queryByText('Cuenta de usuario')).toBeNull();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(Put).toHaveBeenCalledWith('/api/v1/teachers/7', expect.objectContaining({ UserId: 70 })),
    );
  });
});

it('un docente sin cuenta (la API omite el campo) se guarda sin cuenta', () => {
  const Bare = { ...Teacher, UserId: undefined };
  expect(TeacherConfig.FromForm(TeacherConfig.ToForm(Bare as never)).UserId).toBeNull();
});
