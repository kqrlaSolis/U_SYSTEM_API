// Rutas del módulo de autenticación (minúsculas con guiones, como el resto de la app).
export const LoginPath = '/login';
export const ChangePasswordPath = '/change-password';
export const ProfilePath = '/profile';

// Estado que RequireAuth deja al mandar al login: a qué ruta volver y de qué usuario era
export interface LoginRedirectState {
  From: string;
  FromUserId: number | null;
}

// Ruta a la que entra un usuario tras iniciar sesión. Solo regresa a la ruta previa si
// pertenecía al mismo usuario; si no, otro usuario terminaría en la pantalla del anterior.
export function ResolvePostLoginPath(State: unknown, UserId: number | null): string {
  const Redirect = State as Partial<LoginRedirectState> | null;

  if (
    Redirect === null ||
    typeof Redirect.From !== 'string' ||
    Redirect.From === LoginPath ||
    Redirect.FromUserId === null ||
    Redirect.FromUserId === undefined ||
    Redirect.FromUserId !== UserId
  ) {
    return '/';
  }

  return Redirect.From;
}
