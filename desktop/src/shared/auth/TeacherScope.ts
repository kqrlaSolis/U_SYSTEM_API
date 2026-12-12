import type { AuthUser } from './AuthResponse';

// Roles con alcance sobre todos los grupos; misma regla que GradeService en la API
const UnrestrictedRoles = ['Administrator', 'Registrar', 'ProgramCoordinator'];

// Usuario que solo es docente: trabaja únicamente con los grupos que tiene asignados
export function IsTeacherOnly(User: AuthUser | null): boolean {
  return (
    User !== null &&
    User.Roles.includes('Teacher') &&
    !User.Roles.some((Role) => UnrestrictedRoles.includes(Role))
  );
}
