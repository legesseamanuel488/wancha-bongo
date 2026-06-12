/**
 * Bingo Game Logic - ካርድ ማመንጫ፣ ቢንጎ ማረጋገጫ
 */

// Seeded random (deterministic card generation)
function seedRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

/**
 * ቁጥር (1-400) ሲሰጥ ቋሚ እና ልዩ 5x5 ካርድ ይፈጥራል
 */
export function generateCard(boardNumber: number): (number | string)[][] {
  let seed = boardNumber;

  function pickUnique(min: number, max: number, count: number): number[] {
    const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const result: number[] = [];
    for (let i = 0; i < count; i++) {
      const r = seedRandom(seed++);
      const idx = Math.floor(r * pool.length);
      result.push(pool.splice(idx, 1)[0]);
    }
    return result;
  }

  const B = pickUnique(1, 15, 5);
  const I = pickUnique(16, 30, 5);
  const N = pickUnique(31, 45, 4);
  const G = pickUnique(46, 60, 5);
  const O = pickUnique(61, 75, 5);

  return [
    [B[0], I[0], N[0], G[0], O[0]],
    [B[1], I[1], N[1], G[1], O[1]],
    [B[2], I[2], '⭐', G[2], O[2]], // ፍሪ ስፔስ
    [B[3], I[3], N[2], G[3], O[3]],
    [B[4], I[4], N[3], G[4], O[4]],
  ];
}

export interface BingoResult {
  win: boolean;
  pattern: string | null;
  winningIndices: [number, number][];
}

/**
 * ቢንጎ ማሸነፊያ ያረጋግጣል (rows, cols, diagonals, 4corners)
 */
export function checkBingo(matrix: (number | string)[][], called: number[]): BingoResult {
  const marked = (v: number | string) =>
    v === '⭐' || (typeof v === 'number' && called.includes(v));

  // Rows
  for (let r = 0; r < 5; r++) {
    if (matrix[r].every(marked))
      return { win: true, pattern: `Row ${r + 1}`, winningIndices: [0,1,2,3,4].map(c => [r,c] as [number,number]) };
  }
  // Columns
  for (let c = 0; c < 5; c++) {
    if ([0,1,2,3,4].every(r => marked(matrix[r][c])))
      return { win: true, pattern: `Column ${c + 1}`, winningIndices: [0,1,2,3,4].map(r => [r,c] as [number,number]) };
  }
  // Diagonal \
  if ([0,1,2,3,4].every(i => marked(matrix[i][i])))
    return { win: true, pattern: 'Diagonal \\', winningIndices: [0,1,2,3,4].map(i => [i,i] as [number,number]) };
  // Diagonal /
  if ([0,1,2,3,4].every(i => marked(matrix[i][4-i])))
    return { win: true, pattern: 'Diagonal /', winningIndices: [0,1,2,3,4].map(i => [i,4-i] as [number,number]) };
  // 4 Corners
  if ([matrix[0][0], matrix[0][4], matrix[4][0], matrix[4][4]].every(marked))
    return { win: true, pattern: '4 Corners', winningIndices: [[0,0],[0,4],[4,0],[4,4]] };

  return { win: false, pattern: null, winningIndices: [] };
}

/**
 * ቢንጎ ለመድረስ ስንት ቁጥር እንደሚቀር (proximity indicator)
 */
export function distanceToBingo(matrix: (number | string)[][], called: number[]): number {
  const marked = (v: number | string) =>
    v === '⭐' || (typeof v === 'number' && called.includes(v));
  let min = 5;

  for (let r = 0; r < 5; r++) {
    const m = matrix[r].filter(v => !marked(v)).length;
    if (m < min) min = m;
  }
  for (let c = 0; c < 5; c++) {
    const m = [0,1,2,3,4].filter(r => !marked(matrix[r][c])).length;
    if (m < min) min = m;
  }
  const d1 = [0,1,2,3,4].filter(i => !marked(matrix[i][i])).length;
  if (d1 < min) min = d1;
  const d2 = [0,1,2,3,4].filter(i => !marked(matrix[i][4-i])).length;
  if (d2 < min) min = d2;
  const corners = [matrix[0][0], matrix[0][4], matrix[4][0], matrix[4][4]].filter(v => !marked(v)).length;
  if (corners < min) min = corners;

  return min;
}

/**
 * ሽልማት ሲሰላ (90% of total pool)
 */
export function calculatePrize(stakeAmount: number, playerCount: number): number {
  return Math.floor(stakeAmount * playerCount * 0.9);
}

export const STAKE_OPTIONS = [10, 50, 100, 500];

export const BINGO_COLUMNS = ['B', 'I', 'N', 'G', 'O'];
