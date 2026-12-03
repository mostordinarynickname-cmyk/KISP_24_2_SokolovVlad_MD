export type Player = 'X' | 'O';
export type Cell = Player | null;
export type Board = Cell[][];
export type Difficulty = 'easy' | 'medium' | 'hard';
export type WinLine = [number, number][];
export const MAX_SIZE = 7;
export const EXPAND_EVERY = 6;
export const WIN_CAP = 5;
export const DISASTER_EVERY = 5;
export const DISASTER_MIN_SIZE = 5;
export const requiredLen = (size: number): number => Math.min(size, WIN_CAP);
export const other = (p: Player): Player => (p === 'X' ? 'O' : 'X');
export function makeBoard(size: number): Board {
  return Array.from({ length: size }, () => Array<Cell>(size).fill(null));
}
export function expandBoard(b: Board): Board {
  const nb = makeBoard(b.length + 1);
  for (let r = 0; r < b.length; r++) for (let c = 0; c < b.length; c++) nb[r][c] = b[r][c];
  return nb;
}
export function isFull(b: Board): boolean {
  return b.every((row) => row.every((c) => c !== null));
}
const DIRS: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
function runLen(b: Board, r: number, c: number, p: Player, dr: number, dc: number): number {
  const n = b.length;
  let count = 1;
  let rr = r + dr, cc = c + dc;
  while (rr >= 0 && cc >= 0 && rr < n && cc < n && b[rr][cc] === p) { count++; rr += dr; cc += dc; }
  rr = r - dr; cc = c - dc;
  while (rr >= 0 && cc >= 0 && rr < n && cc < n && b[rr][cc] === p) { count++; rr -= dr; cc -= dc; }
  return count;
}
export function winAt(b: Board, r: number, c: number, p: Player): WinLine | null {
  const n = b.length;
  const L = requiredLen(n);
  for (const [dr, dc] of DIRS) {
    const cells: WinLine = [[r, c]];
    let rr = r + dr, cc = c + dc;
    while (rr >= 0 && cc >= 0 && rr < n && cc < n && b[rr][cc] === p) { cells.push([rr, cc]); rr += dr; cc += dc; }
    rr = r - dr; cc = c - dc;
    while (rr >= 0 && cc >= 0 && rr < n && cc < n && b[rr][cc] === p) { cells.unshift([rr, cc]); rr -= dr; cc -= dc; }
    if (cells.length >= L) {
      const idx = cells.findIndex(([a, bb]) => a === r && bb === c);
      const start = Math.max(0, Math.min(idx - L + 1, cells.length - L));
      return cells.slice(start, start + L);
    }
  }
  return null;
}
function wouldWin(b: Board, r: number, c: number, p: Player): boolean {
  const L = requiredLen(b.length);
  return DIRS.some(([dr, dc]) => runLen(b, r, c, p, dr, dc) >= L);
}
function cleanProgress(b: Board, r: number, c: number, p: Player): number {
  const L = requiredLen(b.length);
  let best = 0;
  for (const [dr, dc] of DIRS) {
    const v = Math.min(runLen(b, r, c, p, dr, dc), L);
    if (v > best) best = v;
  }
  return best;
}
function empties(b: Board): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < b.length; r++) for (let c = 0; c < b.length; c++) if (!b[r][c]) out.push([r, c]);
  return out;
}
export function aiMove(b: Board, me: Player, diff: Difficulty): [number, number] {
  const cells = empties(b);
  for (const [r, c] of cells) if (wouldWin(b, r, c, me)) return [r, c];
  const blocks = cells.filter(([r, c]) => wouldWin(b, r, c, other(me)));
  if (blocks.length) return blocks[0];
  if (diff === 'easy') return cells[Math.floor(Math.random() * cells.length)];
  const center = (b.length - 1) / 2;
  let best = cells[0];
  let bestScore = -Infinity;
  for (const [r, c] of cells) {
    const my = cleanProgress(b, r, c, me);
    const th = cleanProgress(b, r, c, other(me));
    const cb = -(Math.abs(r - center) + Math.abs(c - center));
    const score = diff === 'hard' ? my * my * 3 + th * th * 2 + cb * 0.5 + Math.random() * 0.1 : my * 2 + th * 1.5 + cb + Math.random() * 2;
    if (score > bestScore) { bestScore = score; best = [r, c]; }
  }
  return best;
}
export type DisasterKind = 'laser' | 'bomb' | 'sniper';
export interface Disaster {
  kind: DisasterKind;
  cells: WinLine;
  axis?: 'row' | 'col';
  index?: number;
  from?: 'top' | 'bottom' | 'left' | 'right';
  center?: [number, number];
  dir?: [number, number];
  start?: [number, number];
  end?: [number, number];
}
export function pickDisaster(b: Board): Disaster {
  const n = b.length;
  const kinds: DisasterKind[] = ['laser', 'bomb', 'sniper'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === 'laser') {
    const axis: 'row' | 'col' = Math.random() < 0.5 ? 'row' : 'col';
    const index = Math.floor(Math.random() * n);
    const from = axis === 'col' ? (Math.random() < 0.5 ? 'top' : 'bottom') : (Math.random() < 0.5 ? 'left' : 'right');
    const cells: WinLine = Array.from({ length: n }, (_, i) => (axis === 'row' ? [index, i] as [number, number] : [i, index] as [number, number]));
    return { kind, cells, axis, index, from };
  }
  if (kind === 'bomb') {
    const r = Math.floor(Math.random() * n);
    const c = Math.floor(Math.random() * n);
    const cells: WinLine = [];
    for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) if (rr >= 0 && cc >= 0 && rr < n && cc < n) cells.push([rr, cc]);
    return { kind, cells, center: [r, c] };
  }
  const diags: { line: WinLine; dir: [number, number] }[] = [];
  for (const [dr, dc] of [[1, 1], [1, -1]] as [number, number][]) {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const pr = r - dr, pc = c - dc;
      if (pr >= 0 && pc >= 0 && pr < n && pc < n) continue;
      const line: WinLine = [];
      let rr = r, cc = c;
      while (rr >= 0 && cc >= 0 && rr < n && cc < n) { line.push([rr, cc]); rr += dr; cc += dc; }
      if (line.length >= 3) diags.push({ line, dir: [dr, dc] });
    }
  }
  const pick = diags[Math.floor(Math.random() * diags.length)];
  return { kind, cells: pick.line, dir: pick.dir, start: pick.line[0], end: pick.line[pick.line.length - 1] };
}
export function applyDisaster(b: Board, d: Disaster): Board {
  const nb = b.map((row) => [...row]);
  for (const [r, c] of d.cells) nb[r][c] = null;
  return nb;
}
export function disasterLabel(d: Disaster): string {
  if (d.kind === 'laser') {
    const side = d.from === 'top' ? 'сверху' : d.from === 'bottom' ? 'снизу' : d.from === 'left' ? 'слева' : 'справа';
    return `🔴 ЛАЗЕР ${side}: ${d.axis === 'row' ? 'строка' : 'столбец'} ${(d.index ?? 0) + 1} выжжен`;
  }
  if (d.kind === 'bomb') return `💣 БОМБА: квадрат 3×3 вокруг (${(d.center?.[0] ?? 0) + 1},${(d.center?.[1] ?? 0) + 1}) выжжен`;
  return '♝ СНАЙПЕР: диагональ сбита слоном';
}