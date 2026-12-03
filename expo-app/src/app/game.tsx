import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { aiMove, applyDisaster, disasterLabel, expandBoard, isFull, makeBoard, other, pickDisaster, requiredLen, winAt, DISASTER_EVERY, DISASTER_MIN_SIZE, EXPAND_EVERY, MAX_SIZE } from '@/game/engine';
import type { Board, Difficulty, Disaster, Player, WinLine } from '@/game/engine';
import { ownerLabel, ownerOfSymbol, resolveSymbols } from '@/game/setup';
import type { FirstRule, Mode } from '@/game/setup';
import { addRecord, loadSettings } from '@/game/storage';
import type { AppSettings } from '@/game/storage';
import { Backdrop, C, Chip, ConfirmDialog, Mark, NeonButton, Panel } from '@/game/ui';
interface Game { board: Board; size: number; moves: number; turn: Player; winner: Player | 'draw' | null; line: WinLine | null; }
const fresh = (): Game => ({ board: makeBoard(3), size: 3, moves: 0, turn: 'X', winner: null, line: null });
function DisasterFX({ d, cell, gap, size }: { d: Disaster; cell: number; gap: number; size: number }) {
  const t = useRef(new Animated.Value(0)).current;
  const boardW = size * cell + (size - 1) * gap;
  const boardH = boardW;
  useEffect(() => {
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 900, useNativeDriver: true }).start();
  }, [d, t]);
  const step = cell + gap;
  if (d.kind === 'laser') {
    const thick = Math.max(6, cell * 0.28);
    const vertical = d.axis === 'col';
    const pos = (d.index ?? 0) * step + cell / 2 - thick / 2;
    const travel = boardH + 120;
    const fromNeg = d.from === 'top' || d.from === 'left';
    const move = t.interpolate({ inputRange: [0, 1], outputRange: fromNeg ? [-travel, 60] : [60, -travel] });
    const flash = t.interpolate({ inputRange: [0, 0.4, 0.6, 1], outputRange: [0, 0.22, 0.22, 0] });
    return (
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: boardW, height: boardH, overflow: 'visible' }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: boardW, height: boardH, backgroundColor: C.danger, opacity: flash }} />
        <Animated.View style={{ position: 'absolute', ...(vertical ? { left: pos - thick, top: -60, width: thick * 3, height: travel } : { top: pos - thick, left: -60, height: thick * 3, width: travel }), backgroundColor: C.danger, opacity: 0.25, transform: [vertical ? { translateY: move } : { translateX: move }] }} />
        <Animated.View style={{ position: 'absolute', ...(vertical ? { left: pos, top: -60, width: thick, height: travel } : { top: pos, left: -60, height: thick, width: travel }), backgroundColor: C.danger, borderRadius: thick, shadowColor: C.danger, shadowOpacity: 1, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, transform: [vertical ? { translateY: move } : { translateX: move }] }} />
      </View>
    );
  }
  if (d.kind === 'bomb') {
    const [r, c] = d.center ?? [0, 0];
    const x = c * step, y = r * step;
    const ring = cell * 3 + gap * 2;
    const fall = t.interpolate({ inputRange: [0, 0.4, 1], outputRange: [-200, y, y], extrapolate: 'clamp' });
    const bombOpacity = t.interpolate({ inputRange: [0, 0.4, 0.45, 0.55, 1], outputRange: [1, 1, 1, 0, 0], extrapolate: 'clamp' });
    const ringScale = t.interpolate({ inputRange: [0.4, 0.45, 1], outputRange: [0.1, 0.6, 2.4], extrapolate: 'clamp' });
    const ringOpacity = t.interpolate({ inputRange: [0.4, 0.45, 0.75, 1], outputRange: [0, 1, 0.5, 0], extrapolate: 'clamp' });
    const flash = t.interpolate({ inputRange: [0.4, 0.45, 0.7, 1], outputRange: [0, 0.3, 0.1, 0], extrapolate: 'clamp' });
    return (
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: boardW, height: boardH, overflow: 'visible' }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, width: boardW, height: boardH, backgroundColor: C.amber, opacity: flash }} />
        <Animated.View style={{ position: 'absolute', left: x + cell / 2 - ring / 2, top: y + cell / 2 - ring / 2, width: ring, height: ring, borderRadius: ring / 2, borderWidth: 4, borderColor: C.danger, opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
        <Animated.View style={{ position: 'absolute', left: x + cell / 2 - ring / 3, top: y + cell / 2 - ring / 3, width: ring * 0.66, height: ring * 0.66, borderRadius: ring / 3, borderWidth: 3, borderColor: C.amber, opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
        <Animated.Text style={{ position: 'absolute', left: x + cell * 0.08, top: 0, fontSize: cell * 0.84, opacity: bombOpacity, transform: [{ translateY: fall }] }}>💣</Animated.Text>
      </View>
    );
  }
  const s = d.start ?? [0, 0];
  const e = d.end ?? [0, 0];
  const sx = s[1] * step, sy = s[0] * step;
  const ex = e[1] * step, ey = e[0] * step;
  const mx = (sx + ex) / 2 + cell / 2, my = (sy + ey) / 2 + cell / 2;
  const len = d.cells.length * step;
  const angle = (d.dir?.[1] ?? 1) === 1 ? '45deg' : '-45deg';
  const tx = t.interpolate({ inputRange: [0, 1], outputRange: [sx, ex] });
  const ty = t.interpolate({ inputRange: [0, 1], outputRange: [sy, ey] });
  const trail = t.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.8, 0.8, 0] });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: boardW, height: boardH, overflow: 'visible' }}>
      <Animated.View style={{ position: 'absolute', left: mx - len / 2, top: my - 2, width: len, height: 4, backgroundColor: C.acid, borderRadius: 2, opacity: trail, transform: [{ rotate: angle }] }} />
      <Animated.Text style={{ position: 'absolute', left: 0, top: -cell * 0.18, fontSize: cell * 0.92, color: C.text, textShadowColor: C.acid, textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 }, transform: [{ translateX: tx }, { translateY: ty }] }}>♝</Animated.Text>
    </View>
  );
}
export default function GameScreen() {
  const q = useLocalSearchParams<Record<string, string>>();
  const mode: Mode = q.mode === 'pvp' ? 'pvp' : 'pvai';
  const rule: FirstRule = q.firstRule === 'random' ? 'random' : 'host';
  const diff = (['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium') as Difficulty;
  const [players, setPlayers] = useState<{ P1: Player; P2: Player }>(() => (q.p1Symbol === 'O' ? { P1: 'O', P2: 'X' } : { P1: 'X', P2: 'O' }));
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [game, setGame] = useState<Game>(fresh);
  const [banner, setBanner] = useState<{ text: string; tone: 'amber' | 'danger' } | null>(null);
  const [confirm, setConfirm] = useState<null | 'abort' | 'reset'>(null);
  const [disaster, setDisaster] = useState<Disaster | null>(null);
  const [disasterCount, setDisasterCount] = useState(0);
  const disasterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scale = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  useEffect(() => { loadSettings().then(setSettings); return () => { if (disasterTimer.current) clearTimeout(disasterTimer.current); }; }, []);
  const aiSymbol: Player | null = mode === 'pvai' ? players.P2 : null;
  const busy = !!disaster || !!confirm;
  const buzz = useCallback((kind: 'tap' | 'win' | 'grow' | 'disaster') => {
    if (!settings?.haptics || Platform.OS === 'web') return;
    try {
      if (kind === 'tap') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (kind === 'grow') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      if (kind === 'win') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (kind === 'disaster') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}
  }, [settings]);
  const place = useCallback((r: number, c: number) => {
    if (game.winner || game.board[r][c] || busy) return;
    const nb = game.board.map((row) => [...row]);
    nb[r][c] = game.turn;
    const line = winAt(nb, r, c, game.turn);
    const moves = game.moves + 1;
    const record = (winner: Player | 'draw') => addRecord({ id: Date.now().toString(36), ts: Date.now(), mode, firstRule: rule, p1Symbol: players.P1, winner, winnerOwner: winner === 'draw' ? null : ownerOfSymbol(players, winner), moves, size: game.size, disasters: disasterCount });
    if (line) { setGame({ ...game, board: nb, moves, winner: game.turn, line }); buzz('win'); record(game.turn); return; }
    if (isFull(nb)) { setGame({ ...game, board: nb, moves, winner: 'draw', line: null }); record('draw'); return; }
    let board = nb, size = game.size, grew = false;
    if (moves % EXPAND_EVERY === 0 && size < MAX_SIZE) { board = expandBoard(nb); size += 1; grew = true; }
    setGame({ board, size, moves, turn: other(game.turn), winner: null, line: null });
    if (grew) { setBanner({ text: `Поле ${size}×${size}! Теперь нужно ${requiredLen(size)} в ряд`, tone: 'amber' }); buzz('grow'); } else buzz('tap');
    if (moves % DISASTER_EVERY === 0 && size >= DISASTER_MIN_SIZE) {
      const d = pickDisaster(board);
      setDisaster(d);
      setBanner({ text: disasterLabel(d), tone: 'danger' });
      buzz('disaster');
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 450, useNativeDriver: true }).start();
      if (disasterTimer.current) clearTimeout(disasterTimer.current);
      disasterTimer.current = setTimeout(() => {
        setGame((g) => ({ ...g, board: applyDisaster(g.board, d) }));
        setDisaster(null);
        setDisasterCount((n) => n + 1);
      }, 900);
    }
  }, [game, busy, mode, rule, players, buzz, disasterCount, shake]);
  useEffect(() => {
    if (game.winner || busy || !aiSymbol || game.turn !== aiSymbol) return;
    const t = setTimeout(() => { const [r, c] = aiMove(game.board, game.turn, diff); place(r, c); }, 550);
    return () => clearTimeout(t);
  }, [game, busy, aiSymbol, diff, place]);
  useEffect(() => { scale.setValue(0.9); Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start(); }, [game.size, scale]);
  useEffect(() => {
    if (!banner) return;
    bannerAnim.setValue(0);
    Animated.sequence([
      Animated.timing(bannerAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1600),
      Animated.timing(bannerAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => setBanner(null), 2300);
    return () => clearTimeout(t);
  }, [banner, bannerAnim]);
  useEffect(() => { if (game.winner) { overlayAnim.setValue(0); Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start(); } }, [game.winner, overlayAnim]);
  const resetWith = (sy: { p1: Player; p2: Player }) => {
    if (disasterTimer.current) clearTimeout(disasterTimer.current);
    setDisaster(null); setDisasterCount(0);
    setPlayers({ P1: sy.p1, P2: sy.p2 }); setGame(fresh()); setBanner(null); overlayAnim.setValue(0);
  };
  const maxW = Math.min(width - 40, 430);
  const gap = 6;
  const cell = Math.floor((maxW - (game.size - 1) * gap) / game.size);
  const humanTurn = !aiSymbol || game.turn !== aiSymbol;
  const ownerX = ownerOfSymbol(players, 'X');
  const ownerO = ownerOfSymbol(players, 'O');
  const winnerOwner = game.winner && game.winner !== 'draw' ? ownerOfSymbol(players, game.winner) : null;
  const need = requiredLen(game.size);
  const shakeX = shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -7, 7, -5, 5, 0] });
  const bannerColor = banner?.tone === 'danger' ? C.danger : C.amber;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop calm />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 10 }}>
        <Pressable onPress={() => setConfirm('abort')} style={{ padding: 8 }}><Text style={{ color: C.muted, fontSize: 20 }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>{mode === 'pvai' ? 'Player vs AI' : 'Player vs Player'}</Text>
        <Pressable onPress={() => setConfirm('reset')} style={{ padding: 8 }}><Text style={{ color: C.amber, fontSize: 20 }}>↻</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingHorizontal: 16, flexWrap: 'wrap' }}>
        <View style={{ opacity: game.turn === 'X' && !game.winner ? 1 : 0.35 }}><Chip label={`${ownerLabel(mode, ownerX)} • X`} color={C.x} /></View>
        <Text style={{ color: C.muted, fontSize: 13 }}>ход {game.moves + 1}</Text>
        <View style={{ opacity: game.turn === 'O' && !game.winner ? 1 : 0.35 }}><Chip label={`${ownerLabel(mode, ownerO)} • O`} color={C.o} /></View>
        <View style={{ flexDirection: 'row', gap: 4, marginLeft: 8 }}>
          {Array.from({ length: EXPAND_EVERY }, (_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i < game.moves % EXPAND_EVERY ? C.amber : C.grid }} />)}
        </View>
      </View>
      <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>
        {game.size < MAX_SIZE ? `Расширение через ${EXPAND_EVERY - (game.moves % EXPAND_EVERY)} ход(а) • нужно ${need} в ряд` : `Максимальное поле • нужно ${need} в ряд`}
      </Text>
      {game.size >= DISASTER_MIN_SIZE && !game.winner && (
        <Text style={{ color: C.danger, fontSize: 12, textAlign: 'center', marginTop: 2, fontWeight: '700' }}>
          ⚡ Катастрофа через {DISASTER_EVERY - (game.moves % DISASTER_EVERY)} ход(а) • ⚡ в партии: {disasterCount}
        </Text>
      )}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ transform: [{ scale }, { translateX: shakeX }] }}>
          {game.board.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap, marginBottom: gap }}>
              {row.map((v, c) => {
                const win = game.line?.some(([rr, cc]) => rr === r && cc === c);
                const doomed = disaster?.cells.some(([rr, cc]) => rr === r && cc === c);
                return (
                  <Pressable key={c} disabled={!!game.winner || !!v || !humanTurn || busy} onPress={() => place(r, c)}
                    style={({ pressed }) => ({ width: cell, height: cell, borderRadius: 12, backgroundColor: win ? C.acid + '22' : doomed ? C.danger + '22' : pressed ? C.surface2 : C.surface, borderWidth: 1, borderColor: win ? C.acid : doomed ? C.danger : C.grid, alignItems: 'center', justifyContent: 'center', shadowColor: win ? C.acid : doomed ? C.danger : 'transparent', shadowOpacity: 0.8, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } })}>
                    {v ? <Mark p={v} size={cell * 0.58} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
          {disaster && <DisasterFX d={disaster} cell={cell} gap={gap} size={game.size} />}
        </Animated.View>
      </View>
      {banner ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 150, left: 0, right: 0, alignItems: 'center', opacity: bannerAnim, paddingHorizontal: 16 }}>
          <View style={{ backgroundColor: bannerColor + '22', borderWidth: 1, borderColor: bannerColor, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
            <Text style={{ color: bannerColor, fontWeight: '800', fontSize: 13, textAlign: 'center' }}>{banner.text}</Text>
          </View>
        </Animated.View>
      ) : null}
      {game.winner ? (
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,11,22,0.88)', alignItems: 'center', justifyContent: 'center', padding: 24, opacity: overlayAnim }}>
          <Panel style={{ width: '100%', maxWidth: 360, alignItems: 'center', gap: 12 }}>
            {game.winner !== 'draw' ? <Mark p={game.winner} size={64} /> : <Text style={{ fontSize: 44 }}>🤝</Text>}
            <Text style={{ fontSize: 30, fontWeight: '900', color: game.winner === 'X' ? C.x : game.winner === 'O' ? C.o : C.amber }}>
              {game.winner === 'draw' ? 'Ничья!' : `Победа ${game.winner}!`}
            </Text>
            {winnerOwner ? <Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>{ownerLabel(mode, winnerOwner)}</Text> : null}
            <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>{game.moves} ходов • поле {game.size}×{game.size} • ⚡ {disasterCount} • первый ход: {rule === 'host' ? 'хост' : 'жребий'}</Text>
            <View style={{ width: '100%', gap: 10 }}>
              <NeonButton small title="Реванш" tone="mix" onPress={() => resetWith(rule === 'random' ? resolveSymbols('random') : { p1: 'X', p2: 'O' })} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><NeonButton small title="Сменить режим" tone="ghost" onPress={() => router.replace('/setup')} /></View>
                <View style={{ flex: 1 }}><NeonButton small title="В меню" tone="ghost" onPress={() => router.replace('/')} /></View>
              </View>
            </View>
          </Panel>
        </Animated.View>
      ) : null}
      <ConfirmDialog visible={confirm === 'abort'} title="Прервать партию?" text="Результат не будет записан в историю." confirmLabel="Прервать" onConfirm={() => router.replace('/')} onCancel={() => setConfirm(null)} />
      <ConfirmDialog visible={confirm === 'reset'} title="Сбросить партию?" text="Текущие ходы будут потеряны, расклад останется прежним." confirmLabel="Сбросить" tone="mix" onConfirm={() => { setConfirm(null); resetWith({ p1: players.P1, p2: players.P2 }); }} onCancel={() => setConfirm(null)} />
    </View>
  );
}