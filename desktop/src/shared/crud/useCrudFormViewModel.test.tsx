import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorException } from '../http/ApiErrorException';
import { Toast } from '../notifications/Toast';
import type { CrudConfig, CrudRow } from './CrudTypes';
import { useCrudFormViewModel } from './useCrudFormViewModel';

interface TestRow extends CrudRow {
  Name: string;
}

interface TestRequest {
  Name: string;
}

const Mocks = {
  List: vi.fn(),
  Load: vi.fn(),
  Create: vi.fn(),
  Update: vi.fn(),
};

const Config: CrudConfig<TestRow, TestRequest> = {
  Route: '/tests',
  TitleKey: 'Careers.Title',
  SubtitleKey: 'Careers.Subtitle',
  NewKey: 'Careers.New',
  EditKey: 'Careers.Edit',
  EmptyKey: 'Careers.Empty',
  SearchKey: 'Careers.Search',
  PermissionView: 'Careers.View',
  PermissionCreate: 'Careers.Create',
  PermissionEdit: 'Careers.Edit',
  PermissionDelete: 'Careers.Delete',
  Columns: [{ Field: 'Name', HeaderKey: 'Careers.Columns.Name' }],
  Fields: [{ Name: 'Name', LabelKey: 'Careers.Columns.Name', Required: true }],
  EmptyForm: { Name: '' },
  List: Mocks.List,
  Load: Mocks.Load,
  Create: Mocks.Create,
  Update: Mocks.Update,
  ToForm: (Row) => ({ Name: Row.Name }),
  FromForm: (Values) => ({ Name: Values.Name }),
};

const Wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;

describe('useCrudFormViewModel', () => {
  beforeEach(() => {
    Mocks.Create.mockReset();
    Toast.Clear();
  });

  it('conserva lo capturado y avisa con toast cuando falla el guardado', async () => {
    Mocks.Create.mockRejectedValue(
      new ApiErrorException('Los datos enviados no son válidos.', 'Validation.Invalid', 400, [
        { Code: 'Validation.Invalid', Field: 'Request.Name', Message: 'El nombre no es válido.' },
      ]),
    );

    const RenderedHook = renderHook(() => useCrudFormViewModel(Config), { wrapper: Wrapper });

    act(() => {
      RenderedHook.result.current.SetValue('Name', 'Derecho');
    });
    await act(async () => {
      await RenderedHook.result.current.Submit();
    });

    await waitFor(() => {
      expect(RenderedHook.result.current.IsSubmitting).toBe(false);
    });
    // ErrorMessage reemplaza el formulario en ITPage: un guardado fallido no debe usarlo
    expect(RenderedHook.result.current.ErrorMessage).toBeNull();
    expect(RenderedHook.result.current.Values.Name).toBe('Derecho');
    expect(RenderedHook.result.current.Errors.Name).toBe('El nombre no es válido.');
    expect(Toast.GetSnapshot()?.Message).toBe('Los datos enviados no son válidos.');
  });
});
