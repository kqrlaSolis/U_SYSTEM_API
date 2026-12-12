import { useEffect, useState } from 'react';
import type { CrudCatalogKey, CrudOption } from '../crud/CrudTypes';
import type { PagedResult } from '../http/ApiResponse';
import { SessionCleanup } from '../auth/SessionCleanup';
import { HttpClient } from '../http/HttpClient';
import { Toast } from '../notifications/Toast';

// Solo los campos que se muestran en las opciones; los tipos completos viven en cada módulo.
interface CodeNameRow { Id: number; Code: string; Name: string }
interface TermRow { Id: number; Code: string; Name: string; Status: string }
interface PlanRow { Id: number; Code: string; Version: number | string; CareerId: number }
interface StudentRow {
  Id: number;
  StudentNumber: string;
  FullName: string;
  Curp: string;
  CareerId: number;
  StudyPlanId: number;
}
interface SubjectRow { Id: number; Code: string; Name: string; IsActive: boolean }
interface TeacherRow {
  Id: number;
  EmployeeNumber: string;
  FullName: string;
  UserId: number | null;
  IsActive: boolean;
}
interface UserRow { Id: number; Username: string; FullName: string; IsActive: boolean; Roles: string[] }
interface GroupRow {
  Id: number;
  AcademicTermId: number;
  SubjectId: number;
  TeacherId: number | null;
  Code: string;
  EnrolledCount: number;
  Capacity: number;
  Status: string;
}

export type CatalogOptions = Record<CrudCatalogKey, CrudOption[]>;

const CacheTtlMs = 5000;

// Se consulta la API directamente (no los servicios de modules/) para que shared/ no dependa de los módulos.
async function GetAllPages<TRow>(Path: string): Promise<TRow[]> {
  const FirstPage = await HttpClient.Get<PagedResult<TRow>>(Path, {
    Page: 1,
    PageSize: 100,
    Search: '',
  });
  const Items = [...FirstPage.Items];
  const TotalPages = Math.ceil(FirstPage.TotalCount / 100);

  for (let CurrentPage = 2; CurrentPage <= TotalPages; CurrentPage += 1) {
    const NextPage = await HttpClient.Get<PagedResult<TRow>>(Path, {
      Page: CurrentPage,
      PageSize: 100,
      Search: '',
    });
    Items.push(...NextPage.Items);
  }

  return Items;
}

// Cache breve para compartir la misma petición entre controles montados al mismo tiempo,
// sin dejar obsoletos los catálogos tras dar de alta carreras, alumnos o grupos.
const Cache = new Map<string, { Rows: Promise<unknown[]>; ExpiresAt: number }>();

SessionCleanup.Register(() => {
  Cache.clear();
});

// Varias pantallas y catálogos comparten la misma consulta durante unos segundos
function LoadRows<TRow>(Path: string): Promise<TRow[]> {
  const Cached = Cache.get(Path);
  if (Cached !== undefined && Date.now() < Cached.ExpiresAt) {
    return Cached.Rows as Promise<TRow[]>;
  }

  const Rows = GetAllPages<TRow>(Path);
  const Entry = { Rows, ExpiresAt: Date.now() + CacheTtlMs };
  Cache.set(Path, Entry);
  // Una consulta que falla no se guarda: la siguiente pantalla lo vuelve a intentar
  Rows.catch(() => {
    if (Cache.get(Path) === Entry) {
      Cache.delete(Path);
    }
  });
  return Rows;
}

const LoadTerms = () => LoadRows<TermRow>('/api/v1/academic-terms');

function ToTermOption(Term: TermRow): CrudOption {
  return { value: String(Term.Id), label: `${Term.Code} · ${Term.Name}`, status: Term.Status };
}

async function LoadGroupOptions(IsIncluded: (Group: GroupRow) => boolean): Promise<CrudOption[]> {
  const [Groups, Terms, Subjects] = await Promise.all([
    LoadRows<GroupRow>('/api/v1/class-groups'),
    LoadTerms(),
    // Sin permiso de materias el grupo se muestra solo con su clave
    LoadRows<SubjectRow>('/api/v1/subjects').catch((): SubjectRow[] => []),
  ]);
  const SubjectNameById = new Map(Subjects.map((Subject) => [Subject.Id, Subject.Name]));
  const TermCodeById = new Map(Terms.map((Term) => [Term.Id, Term.Code]));

  return Groups.filter(IsIncluded).map((Group) => {
    const TermCode = TermCodeById.get(Group.AcademicTermId);
    const SubjectName = SubjectNameById.get(Group.SubjectId);
    const Name = [TermCode, Group.Code, SubjectName].filter((Part) => Part !== undefined).join(' · ');
    return {
      value: String(Group.Id),
      label: `${Name} (${Group.EnrolledCount}/${Group.Capacity})`,
      academicTermId: String(Group.AcademicTermId),
      teacherId: String(Group.TeacherId ?? ''),
      status: Group.Status,
    };
  });
}

const Loaders: Record<CrudCatalogKey, () => Promise<CrudOption[]>> = {
  Careers: async () =>
    (await LoadRows<CodeNameRow>('/api/v1/careers')).map((Career) => ({
      value: String(Career.Id),
      label: `${Career.Code} · ${Career.Name}`,
    })),
  Terms: async () => (await LoadTerms()).map(ToTermOption),
  CurrentTerms: async () =>
    (await LoadTerms())
      .filter((Term) => Term.Status === 'Open' || Term.Status === 'InProgress')
      .map(ToTermOption),
  Plans: async () =>
    (await LoadRows<PlanRow>('/api/v1/study-plans')).map((Plan) => ({
      value: String(Plan.Id),
      label: `${Plan.Code} v${Plan.Version}`,
      careerId: String(Plan.CareerId),
    })),
  Students: async () =>
    (await LoadRows<StudentRow>('/api/v1/students')).map((Student) => ({
      value: String(Student.Id),
      label: `${Student.StudentNumber} · ${Student.FullName}`,
      careerId: String(Student.CareerId),
      studyPlanId: String(Student.StudyPlanId),
      search: Student.Curp,
    })),
  Subjects: async () =>
    (await LoadRows<SubjectRow>('/api/v1/subjects')).map((Subject) => ({
      value: String(Subject.Id),
      label: `${Subject.Code} · ${Subject.Name}`,
      isActive: String(Subject.IsActive),
    })),
  Teachers: async () =>
    (await LoadRows<TeacherRow>('/api/v1/teachers')).map((Teacher) => ({
      value: String(Teacher.Id),
      label: `${Teacher.EmployeeNumber} · ${Teacher.FullName}`,
      userId: String(Teacher.UserId ?? ''),
      isActive: String(Teacher.IsActive),
    })),
  // Cuentas que se pueden ligar a un docente; las demás solo sirven para mostrar una liga ya guardada
  TeacherUsers: async () =>
    (await LoadRows<UserRow>('/api/v1/users')).map((User) => ({
      value: String(User.Id),
      label: `${User.Username} · ${User.FullName}`,
      isActive: String(User.IsActive && User.Roles.includes('Teacher')),
    })),
  Groups: () => LoadGroupOptions(() => true),
  OpenGroups: () =>
    LoadGroupOptions(
      (Group) => Group.Status.toLowerCase() === 'open' && Group.EnrolledCount < Group.Capacity,
    ),
};

const EmptyOptions: CatalogOptions = {
  Careers: [],
  Terms: [],
  CurrentTerms: [],
  Plans: [],
  Students: [],
  Subjects: [],
  Teachers: [],
  TeacherUsers: [],
  Groups: [],
  OpenGroups: [],
};

// Opciones de catálogo para selects, filtros y columnas. Solo se consultan los catálogos pedidos: así una
// pantalla no depende de permisos que no necesita.
export function useCatalogOptions(Keys: readonly CrudCatalogKey[]): CatalogOptions {
  const [Options, SetOptions] = useState<CatalogOptions>(EmptyOptions);
  // Texto estable: el arreglo puede crearse de nuevo en cada render
  const KeyList = [...new Set(Keys)].sort().join(',');

  useEffect(() => {
    if (KeyList === '') {
      return undefined;
    }

    let Active = true;
    const Requested = KeyList.split(',') as CrudCatalogKey[];

    void Promise.allSettled(Requested.map((Key) => Loaders[Key]())).then((Results) => {
      if (!Active) {
        return;
      }

      const Loaded: Partial<CatalogOptions> = {};
      Results.forEach((Result, Index) => {
        if (Result.status === 'fulfilled') {
          Loaded[Requested[Index]] = Result.value;
        }
      });
      SetOptions({ ...EmptyOptions, ...Loaded });

      // Lo que no cargó queda vacío; la pantalla sigue funcionando y se avisa el motivo una sola vez
      const Failure = Results.find((Result) => Result.status === 'rejected');
      if (Failure !== undefined) {
        Toast.FromError(Failure.reason);
      }
    });

    return () => {
      Active = false;
    };
  }, [KeyList]);

  return Options;
}
