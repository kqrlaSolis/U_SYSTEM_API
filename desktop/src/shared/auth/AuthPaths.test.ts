import { describe, expect, it } from 'vitest';
import { ResolvePostLoginPath } from './AuthPaths';

describe('ResolvePostLoginPath', () => {
  it('regresa a la ruta previa cuando entra el mismo usuario', () => {
    expect(ResolvePostLoginPath({ From: '/grades', FromUserId: 7 }, 7)).toBe('/grades');
  });

  it('manda al inicio cuando entra otro usuario', () => {
    expect(ResolvePostLoginPath({ From: '/grades', FromUserId: 7 }, 1)).toBe('/');
  });

  it('manda al inicio sin estado o sin usuario de origen', () => {
    expect(ResolvePostLoginPath(null, 1)).toBe('/');
    expect(ResolvePostLoginPath({ From: '/grades', FromUserId: null }, 1)).toBe('/');
    expect(ResolvePostLoginPath({ From: '/login', FromUserId: 1 }, 1)).toBe('/');
  });
});
