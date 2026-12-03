import type { Difficulty, Player } from './engine';
export type Mode = 'pvai' | 'pvp';
export type FirstRule = 'host' | 'random';
export interface SetupParams {
  mode: Mode;
  firstRule: FirstRule;
  difficulty: Difficulty;
  p1Symbol: Player;
  p2Symbol: Player;
}
export function resolveSymbols(rule: FirstRule): { p1: Player; p2: Player } {
  if (rule === 'host') return { p1: 'X', p2: 'O' };
  const p1: Player = Math.random() < 0.5 ? 'X' : 'O';
  return { p1, p2: p1 === 'X' ? 'O' : 'X' };
}
export function makeSetup(mode: Mode, rule: FirstRule, difficulty: Difficulty): SetupParams {
  const s = resolveSymbols(rule);
  return { mode, firstRule: rule, difficulty, p1Symbol: s.p1, p2Symbol: s.p2 };
}
export function ownerOfSymbol(p: { P1: Player; P2: Player }, sym: Player): 'P1' | 'P2' {
  return p.P1 === sym ? 'P1' : 'P2';
}
export function ownerLabel(mode: Mode, owner: 'P1' | 'P2'): string {
  if (owner === 'P1') return 'Игрок 1';
  return mode === 'pvai' ? 'ИИ' : 'Игрок 2';
}