import type { Grade, GradeItemRequest } from './Grade';

export const ScoreFields = ['Partial1', 'Partial2', 'Partial3', 'Ordinary', 'FinalScore'] as const;
export type ScoreField = (typeof ScoreFields)[number];

export const GradeStatuses = ['InProgress', 'Passed', 'Failed', 'NoRight', 'NotPresented'] as const;

// Lo que se está escribiendo en la fila de un alumno: texto, para no estorbar mientras se teclea
export type GradeDraft = Record<ScoreField, string> & { Status: string };

const MaxScore = 10;
// Mínimo aprobatorio de la escuela (docs/Architecture/Decisions.md). Solo propone el estatus.
const MinPassingScore = 7;

const ScorePattern = /^\d{1,2}([.,]\d{0,2})?$/;

// null: vacía. undefined: no es una calificación válida.
export function ParseScore(Text: string): number | null | undefined {
  const Clean = Text.trim();
  if (Clean === '') {
    return null;
  }

  if (!ScorePattern.test(Clean)) {
    return undefined;
  }

  const Score = Number(Clean.replace(',', '.'));
  return Score <= MaxScore ? Score : undefined;
}

export function ToDraft(Row: Grade): GradeDraft {
  const ToText = (Score: number | null) => (Score === null ? '' : String(Score));
  return {
    Partial1: ToText(Row.Partial1),
    Partial2: ToText(Row.Partial2),
    Partial3: ToText(Row.Partial3),
    Ordinary: ToText(Row.Ordinary),
    FinalScore: ToText(Row.FinalScore),
    Status: Row.Status,
  };
}

// La final propone Aprobada o Reprobada; "Sin derecho" y "No presentó" los decide quien captura
export function WithScore(Draft: GradeDraft, Field: ScoreField, Text: string): GradeDraft {
  const Next = { ...Draft, [Field]: Text };
  if (Field !== 'FinalScore' || !['InProgress', 'Passed', 'Failed'].includes(Draft.Status)) {
    return Next;
  }

  const Score = ParseScore(Text);
  if (Score === undefined) {
    return Next;
  }

  if (Score === null) {
    return { ...Next, Status: 'InProgress' };
  }

  return { ...Next, Status: Score >= MinPassingScore ? 'Passed' : 'Failed' };
}

export function IsChanged(Row: Grade, Draft: GradeDraft): boolean {
  return Draft.Status !== Row.Status || ScoreFields.some((Field) => ParseScore(Draft[Field]) !== Row[Field]);
}

export function HasInvalidScore(Draft: GradeDraft): boolean {
  return ScoreFields.some((Field) => ParseScore(Draft[Field]) === undefined);
}

export function ToRequest(Row: Grade, Draft: GradeDraft): GradeItemRequest {
  const Score = (Field: ScoreField) => ParseScore(Draft[Field]) ?? null;
  return {
    EnrollmentId: Row.EnrollmentId,
    Partial1: Score('Partial1'),
    Partial2: Score('Partial2'),
    Partial3: Score('Partial3'),
    Ordinary: Score('Ordinary'),
    FinalScore: Score('FinalScore'),
    Status: Draft.Status,
  };
}
