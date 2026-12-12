import { useEffect, useState } from 'react';
import type { CrudOption } from '../crud/CrudTypes';
import type { PagedResult } from '../http/ApiResponse';
import { SessionCleanup } from '../auth/SessionCleanup';
import { HttpClient } from '../http/HttpClient';
import { Toast } from '../notifications/Toast';

// Solo los campos que se muestran en las opciones; los tipos completos viven en cada módulo.
interface CodeNameRow { Id: number; Code: string; Name: string }
interface TermRow { Id: number; Code: string; Name: string; Status: string }
interface PlanRow { Id: number; Code: string; Version: number | string; CareerId: number }
interface StudentRow { Id: number; StudentNumber: string; FullName: string; CareerId: number }
interface GroupRow {
  Id: number;
  AcademicTermId: number;
  Code: string;
  EnrolledCount: number;
  Capacity: number;
  Status: string;
}

export interface CatalogOptions {
  Careers: CrudOption[];
  Terms: CrudOption[];
  CurrentTerms: CrudOption[];
  Plans: CrudOption[];
  Students: CrudOption[];
  Groups: CrudOption[];
  OpenGroups: CrudOption[];
}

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
let Cache: Promise<CatalogOptions> | null = null;
let CacheExpiresAt = 0;

SessionCleanup.Register(() => {
  Cache = null;
});

async function LoadOptions(): Promise<CatalogOptions> {
  const Now = Date.now();
  if (Cache === null || Now >= CacheExpiresAt) {
    CacheExpiresAt = Now + CacheTtlMs;
    Cache = (async () => {
      const [Careers, Terms, Plans, Students, Groups] = await Promise.all([
        GetAllPages<CodeNameRow>('/api/v1/careers'),
        GetAllPages<TermRow>('/api/v1/academic-terms'),
        GetAllPages<PlanRow>('/api/v1/study-plans'),
        GetAllPages<StudentRow>('/api/v1/students'),
        GetAllPages<GroupRow>('/api/v1/class-groups'),
      ]);

      const TermCodeById = new Map<number, string>(
        Terms.map((Term) => [Term.Id, Term.Code]),
      );

      const FormatGroupLabel = (Group: GroupRow): string => {
        const TermCode = TermCodeById.get(Group.AcademicTermId);
        const Prefix = TermCode !== undefined ? `${TermCode} · ` : '';
        return `${Prefix}${Group.Code} (${Group.EnrolledCount}/${Group.Capacity})`;
      };

      const TermOptions = Terms.map((Term) => ({
        value: String(Term.Id),
        label: `${Term.Code} · ${Term.Name}`,
        status: Term.Status,
      }));

      return {
        Careers: Careers.map((Career) => ({
          value: String(Career.Id),
          label: `${Career.Code} · ${Career.Name}`,
        })),
        Terms: TermOptions,
        CurrentTerms: TermOptions.filter(
          (Term) => Term.status === 'Open' || Term.status === 'InProgress',
        ),
        Plans: Plans.map((Plan) => ({
          value: String(Plan.Id),
          label: `${Plan.Code} v${Plan.Version}`,
          careerId: String(Plan.CareerId),
        })),
        Students: Students.map((Student) => ({
          value: String(Student.Id),
          label: `${Student.StudentNumber} · ${Student.FullName}`,
          careerId: String(Student.CareerId),
        })),
        Groups: Groups.map((Group) => ({
          value: String(Group.Id),
          label: FormatGroupLabel(Group),
          academicTermId: String(Group.AcademicTermId),
        })),
        OpenGroups: Groups.filter(
          (Group) =>
            Group.Status.toLowerCase() === 'open' && Group.EnrolledCount < Group.Capacity,
        ).map((Group) => ({
          value: String(Group.Id),
          label: FormatGroupLabel(Group),
          academicTermId: String(Group.AcademicTermId),
        })),
      };
    })().catch((CaughtError) => {
      Cache = null;
      CacheExpiresAt = 0;
      throw CaughtError;
    });
  }

  return Cache;
}

// Opciones de catálogo (carreras, periodos, planes, alumnos y grupos) para selects y filtros.
export function useCatalogOptions(Enabled = true): CatalogOptions {
  const [Options, SetOptions] = useState<CatalogOptions>({
    Careers: [],
    Terms: [],
    CurrentTerms: [],
    Plans: [],
    Students: [],
    Groups: [],
    OpenGroups: [],
  });

  useEffect(() => {
    if (!Enabled) {
      return undefined;
    }

    let Active = true;

    LoadOptions()
      .then((Loaded) => {
        if (Active) {
          SetOptions(Loaded);
        }
      })
      .catch((CaughtError: unknown) => {
        // Sin catálogos los filtros quedan vacíos; la tabla sigue funcionando y se avisa el motivo
        if (Active) {
          Toast.FromError(CaughtError);
        }
      });

    return () => {
      Active = false;
    };
  }, [Enabled]);

  return Options;
}
