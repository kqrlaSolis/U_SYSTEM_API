import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetNavigationModules } from '../../../app/layout/NavigationModules';
import { AuthProvider } from '../../../shared/auth/AuthContext';
import { SessionCleanup } from '../../../shared/auth/SessionCleanup';
import { HttpClient } from '../../../shared/http/HttpClient';
import { EnrollmentListPage } from './EnrollmentListPage';

const Rows: Record<string, unknown[]> = {
  '/api/v1/enrollments': [
    { Id: 3, StudentId: 7, AcademicTermId: 4, CareerId: 1, Type: 'ReEnrollment', Status: 'Cancelled', Notes: null, ClassGroupIds: [] },
  ],
  '/api/v1/careers': [{ Id: 1, Code: 'ISC', Name: 'Sistemas' }],
  '/api/v1/academic-terms': [{ Id: 4, Code: '2026-1', Name: 'Enero', Status: 'Open' }],
  '/api/v1/students': [
    { Id: 7, StudentNumber: 'A001', FullName: 'Ana García', Curp: 'X', CareerId: 1, StudyPlanId: 10 },
  ],
};

describe('EnrollmentListPage', () => {
  beforeEach(() => {
    SessionCleanup.Run();
    vi.spyOn(HttpClient, 'Get').mockImplementation(async (Path: string) => {
      const Items = Rows[Path] ?? [];
      return { Items, TotalCount: Items.length } as never;
    });
  });

  it('muestra nombres, tipo y estatus legibles en lugar de Ids', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <EnrollmentListPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText('A001 · Ana García')).not.toBeNull();
    });
    for (const Text of ['2026-1 · Enero', 'ISC · Sistemas', 'Reinscripción']) {
      expect(screen.queryByText(Text)).not.toBeNull();
    }
    expect(screen.queryAllByText('Cancelada').length).toBeGreaterThan(0);
    expect(screen.queryByText('Cancelled')).toBeNull();
  });
});

describe('Menú', () => {
  it('no incluye los módulos ocultos', () => {
    const Ids = GetNavigationModules().map((Entry) => Entry.Id);

    expect(Ids).toContain('enrollments');
    for (const Hidden of ['enrollment-wizard', 'procedure-types', 'payment-concepts', 'course-materials', 'notifications']) {
      expect(Ids).not.toContain(Hidden);
    }
  });
});
