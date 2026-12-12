import { HttpClient } from '../../../shared/http/HttpClient';
import type { Grade, GradeItemRequest, SaveGradesRequest } from './Grade';

const GradesPath = '/api/v1/class-groups';

// La API omite los campos vacíos (WhenWritingNull): una calificación sin capturar llega sin su campo
function WithEmptyScores(Row: Grade): Grade {
  return {
    ...Row,
    Partial1: Row.Partial1 ?? null,
    Partial2: Row.Partial2 ?? null,
    Partial3: Row.Partial3 ?? null,
    Ordinary: Row.Ordinary ?? null,
    FinalScore: Row.FinalScore ?? null,
  };
}

// Servicio de calificaciones: captura masiva por grupo
export const GradesService = {
  async GetByClassGroup(ClassGroupId: number): Promise<Grade[]> {
    return (await HttpClient.Get<Grade[]>(`${GradesPath}/${ClassGroupId}/grades`)).map(WithEmptyScores);
  },

  async Save(ClassGroupId: number, Grades: GradeItemRequest[]): Promise<Grade[]> {
    const Request: SaveGradesRequest = { Grades };
    return (await HttpClient.Put<Grade[]>(`${GradesPath}/${ClassGroupId}/grades`, Request)).map(WithEmptyScores);
  },
};
