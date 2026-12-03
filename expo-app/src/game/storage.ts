import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Difficulty, Player } from './engine';
import type { FirstRule, Mode } from './setup';
export interface AppSettings {
  difficulty: Difficulty;
  firstRule: FirstRule;
  lastMode: Mode;
  haptics: boolean;
}
export const DEFAULT_SETTINGS: AppSettings = { difficulty: 'medium', firstRule: 'host', lastMode: 'pvai', haptics: true };
export interface GameRecord {
  id: string;
  ts: number;
  mode: Mode;
  firstRule: FirstRule;
  p1Symbol: Player;
  winner: Player | 'draw';
  winnerOwner: 'P1' | 'P2' | null;
  moves: number;
  size: number;
  disasters?: number;
}
const S_KEY = 'xevo.settings.v1';
const H_KEY = 'xevo.history.v1';
export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(S_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}
export async function saveSettings(s: AppSettings): Promise<void> {
  try { await AsyncStorage.setItem(S_KEY, JSON.stringify(s)); } catch {}
}
export async function loadHistory(): Promise<GameRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(H_KEY);
    return raw ? (JSON.parse(raw) as GameRecord[]) : [];
  } catch { return []; }
}
export async function addRecord(rec: GameRecord): Promise<void> {
  try {
    const list = await loadHistory();
    list.unshift(rec);
    await AsyncStorage.setItem(H_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {}
}
export async function clearHistory(): Promise<void> {
  try { await AsyncStorage.removeItem(H_KEY); } catch {}
}