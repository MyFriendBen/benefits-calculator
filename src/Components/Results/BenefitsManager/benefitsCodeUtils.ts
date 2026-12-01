// 'reapply' and 'ineligible' are the two sections of the Rejected column.
export type ColumnId = 'eligible' | 'applied' | 'receiving' | 'reapply' | 'ineligible';

export type BoardState = Record<number, ColumnId>;

const COLUMN_TO_INDEX: Record<ColumnId, number> = {
  eligible: 0,
  applied: 1,
  receiving: 2,
  // Index 3 was the single "rejected" column in older codes; those programs land in Ineligible.
  ineligible: 3,
  reapply: 4,
};

const INDEX_TO_COLUMN: Record<number, ColumnId> = {
  0: 'eligible',
  1: 'applied',
  2: 'receiving',
  3: 'ineligible',
  4: 'reapply',
};

/**
 * Encode board state into a compact, URL-safe string.
 * Format: base64(JSON({ programId: columnIndex }))
 */
export function encodeBoardState(state: BoardState): string {
  const compact: Record<string, number> = {};
  for (const [programId, column] of Object.entries(state)) {
    compact[programId] = COLUMN_TO_INDEX[column];
  }
  return btoa(JSON.stringify(compact));
}

/**
 * Decode a benefits code back into board state.
 * Returns null if the code is invalid.
 * Silently drops program IDs not in validProgramIds; new programs default to 'eligible'.
 */
export function decodeBoardState(code: string, validProgramIds: number[]): BoardState | null {
  try {
    const json = atob(code);
    const compact = JSON.parse(json) as Record<string, number>;

    if (typeof compact !== 'object' || compact === null || Array.isArray(compact)) {
      return null;
    }

    const state: BoardState = {};
    const validSet = new Set(validProgramIds);

    // Restore known programs from the code
    for (const [idStr, colIndex] of Object.entries(compact)) {
      const programId = Number(idStr);
      const column = INDEX_TO_COLUMN[colIndex];
      if (isNaN(programId) || column === undefined) {
        return null; // malformed entry
      }
      if (validSet.has(programId)) {
        state[programId] = column;
      }
    }

    // Any valid programs not in the code default to 'eligible'
    for (const id of validProgramIds) {
      if (!(id in state)) {
        state[id] = 'eligible';
      }
    }

    return state;
  } catch {
    return null;
  }
}

export const ALL_COLUMNS: ColumnId[] = ['eligible', 'applied', 'receiving', 'reapply', 'ineligible'];

/**
 * A Benefits Code is the board plus the household's ranked needs, so restoring one brings
 * back both. Format: base64(JSON({ b: { programId: columnIndex }, n: [needId, ...] })).
 * Older codes (the bare board map) still restore; they just leave the needs alone.
 */
export function encodeBenefitsCode(state: BoardState, needs: string[]): string {
  const board: Record<string, number> = {};
  for (const [programId, column] of Object.entries(state)) {
    board[programId] = COLUMN_TO_INDEX[column];
  }
  return btoa(JSON.stringify({ b: board, n: needs }));
}

export type DecodedBenefitsCode = { board: BoardState; needs: string[] | null };

export function decodeBenefitsCode(code: string, validProgramIds: number[]): DecodedBenefitsCode | null {
  try {
    const parsed = JSON.parse(atob(code)) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const isCurrentFormat = typeof record.b === 'object' && record.b !== null && !Array.isArray(record.b);
    const board = decodeBoardState(btoa(JSON.stringify(isCurrentFormat ? record.b : record)), validProgramIds);
    if (board === null) {
      return null;
    }

    const needs =
      isCurrentFormat && Array.isArray(record.n) ? record.n.filter((n): n is string => typeof n === 'string') : null;
    return { board, needs };
  } catch {
    return null;
  }
}
