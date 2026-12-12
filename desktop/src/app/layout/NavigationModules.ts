import type { AuthUser } from '../../shared/auth/AuthResponse';
import { IsTeacherOnly } from '../../shared/auth/TeacherScope';
import { AppRoutes } from '../AppRoutes';

// Entradas del menú lateral. Cada módulo declara las suyas en modules/<Module>/<Module>Routes.tsx.
// Se ven según el permiso, salvo las marcadas con IsHidden; la API siempre valida de nuevo
// (ver docs/Architecture/Desktop.md).
export type NavigationIconName = 'Home' | 'Dashboard' | 'Users' | 'Careers' | 'Subjects' | 'AcademicTerms' | 'StudyPlans' | 'Teachers' | 'Students' | 'CourseMaterials' | 'Enrollments' | 'ClassGroups' | 'Grades' | 'Tracking' | 'ReEnrollments' | 'Notifications' | 'Procedures' | 'Payments' | 'Roles' | 'AuditLogs' | 'Settings';

export interface NavigationModule {
  Id: string;
  Path: string;
  LabelKey: string;
  Icon: NavigationIconName;
  Permission: string | null;
  // Fuera del menú y de los accesos del inicio; la ruta sigue existiendo
  IsHidden?: boolean;
  // Fuera del menú de quien solo es docente, aunque su permiso le deje consultarlo
  IsHiddenForTeachers?: boolean;
}

// Se arma al llamarla (no al importar el archivo): Home usa el menú y a la vez es un módulo de la
// lista, así que leer AppRoutes al cargar este archivo fallaría por la dependencia circular.
export function GetNavigationModules(): NavigationModule[] {
  return AppRoutes.flatMap((Module) => Module.Menu ?? []).filter((Entry) => Entry.IsHidden !== true);
}

// Lo que ve cada usuario en el menú y en los accesos del inicio
export function GetVisibleModules(User: AuthUser | null): NavigationModule[] {
  const TeacherOnly = IsTeacherOnly(User);
  return GetNavigationModules().filter(
    (Entry) =>
      (Entry.Permission === null || (User?.Permissions ?? []).includes(Entry.Permission)) &&
      !(TeacherOnly && Entry.IsHiddenForTeachers === true),
  );
}

// Las tarjetas de un módulo (inicio, dashboard) se ocultan junto con su entrada del menú
export function IsModuleInMenu(Id: string): boolean {
  return GetNavigationModules().some((Entry) => Entry.Id === Id);
}
