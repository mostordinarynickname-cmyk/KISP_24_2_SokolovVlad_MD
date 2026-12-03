import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { aiMove, expandBoard, isFull, makeBoard, other, requiredLen, winAt, EXPAND_EVERY } from '@/game/engine';
import type { Board, Player, WinLine } from '@/game/engine';
import { loadHistory, loadSettings } from '@/game/storage';
import { Backdrop, C, Chip, ConfirmDialog, Mark, NeonButton, Panel } from '@/game/ui';
interface Demo { board: Board; size: number; moves: number; turn: Player; winner: Player | 'draw' | null; line: WinLine | null; hold: number; }
const freshDemo = (): Demo => ({ board: makeBoard(3), size: 3, moves: 0, turn: 'X', winner: null, line: null, hold: 0 });
function demoStep(s: Demo): Demo {
  if (s.winner) return s.hold >= 2 ? freshDemo() : { ...s, hold: s.hold + 1 };
  const [r, c] = aiMove(s.board, s.turn, 'medium');
  const nb = s.board.map((row) => [...row]);
  nb[r][c] = s.turn;
  const line = winAt(nb, r, c, s.turn);
  if (line) return { ...s, board: nb, winner: s.turn, line };
  if (isFull(nb)) return { ...s, board: nb, winner: 'draw' };
  const moves = s.moves + 1;
  let board = nb, size = s.size;
  if (moves % EXPAND_EVERY === 0 && size < 5) { board = expandBoard(nb); size += 1; }
  return { board, size, moves, turn: other(s.turn), winner: null, line: null, hold: 0 };
}
export default function HomeScreen() {
  const [demo, setDemo] = useState<Demo>(freshDemo);
  const [stats, setStats] = useState({ total: 0, x: 0, o: 0, draw: 0 });
  const [exitAsk, setExitAsk] = useState(false);
  const [exitInfo, setExitInfo] = useState(false);
  const [closed, setClosed] = useState(false);
  const intro = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setInterval(() => setDemo((d) => demoStep(d)), 750);
    Animated.timing(intro, { toValue: 1, duration: 700, useNativeDriver: true }).start();
    loadSettings();
    loadHistory().then((h) => setStats({ total: h.length, x: h.filter((r) => r.winner === 'X').length, o: h.filter((r) => r.winner === 'O').length, draw: h.filter((r) => r.winner === 'draw').length }));
    const back = BackHandler.addEventListener('hardwareBackPress', () => { setExitAsk(true); return true; });
    return () => { clearInterval(t); back.remove(); };
  }, [intro]);
  const doExit = () => {
    setExitAsk(false);
    if (Platform.OS === 'android') BackHandler.exitApp();
    else if (Platform.OS === 'web') { try { (globalThis as any).window?.close?.(); } catch {} setClosed(true); }
    else setExitInfo(true);
  };
  const gap = 6;
  const cell = Math.floor((210 - (demo.size - 1) * gap) / demo.size);
  if (closed) return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
      <Text style={{ color: C.text, fontSize: 26, fontWeight: '900' }}>Сеанс завершён</Text>
      <NeonButton title="Вернуться в меню" tone="mix" onPress={() => setClosed(false)} />
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ padding: 22, paddingTop: 56, paddingBottom: 40 }} indicatorStyle="white">
        <Animated.View style={{ opacity: intro, transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
          <Text style={{ fontSize: 34, fontWeight: '900', letterSpacing: 1, color: C.text, textAlign: 'center' }}>
            <Text style={{ color: C.x }}>X</Text>_Evolution_<Text style={{ color: C.o }}>O</Text>
          </Text>
          <Text style={{ color: C.muted, textAlign: 'center', marginTop: 6, fontSize: 14 }}>Крестики-нолики, которые растут вместе с тобой</Text>
        </Animated.View>
        <Panel style={{ marginTop: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ color: C.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>LIVE-ДЕМО • ПОЛЕ РАСТЁТ КАЖДЫЕ 6 ХОДОВ</Text>
            <Chip label={`${demo.size}×${demo.size}`} color={C.amber} />
          </View>
          <View style={{ alignItems: 'center' }}>
            {demo.board.map((row, r) => (
              <View key={r} style={{ flexDirection: 'row', gap, marginBottom: gap }}>
                {row.map((v, c) => {
                  const win = demo.line?.some(([rr, cc]) => rr === r && cc === c);
                  return <View key={c} style={{ width: cell, height: cell, borderRadius: 10, backgroundColor: win ? C.acid + '22' : C.surface2, borderWidth: 1, borderColor: win ? C.acid : C.grid, alignItems: 'center', justifyContent: 'center' }}>{v ? <Mark p={v} size={cell * 0.55} /> : null}</View>;
                })}
              </View>
            ))}
          </View>
          <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>
            {demo.winner ? (demo.winner === 'draw' ? 'Ничья — новая партия…' : `Победа ${demo.winner}! Новая партия…`) : `Ход ${demo.moves + 1} • нужно ${requiredLen(demo.size)} в ряд`}
          </Text>
        </Panel>
        <Panel style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[3, 4, 5, 6, 7].map((n, i) => (
              <React.Fragment key={n}>
                {i > 0 && <Text style={{ color: C.muted }}>→</Text>}
                <Chip label={`${n}×${n}`} color={n <= 3 ? C.x : n <= 5 ? C.info : C.o} />
              </React.Fragment>
            ))}
          </View>
          <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 19 }}>Каждые 6 ходов поле расширяется вплоть до 7×7. Победа — линия из 5 символов подряд по строке, столбцу или диагонали; на полях меньше 5 — по размеру поля.</Text>
        </Panel>
        <Panel style={{ marginTop: 14, borderColor: C.danger }}>
          <Text style={{ color: C.danger, fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 10 }}>⚡ КАТАСТРОФЫ • КАЖДЫЕ 5 ХОДОВ НА ПОЛЯХ 5×5 И БОЛЬШЕ</Text>
          <View style={{ gap: 8 }}>
            <Text style={{ color: C.text, fontSize: 13, lineHeight: 18 }}><Text style={{ fontWeight: '800' }}>🔴 Лазер.</Text> <Text style={{ color: C.muted }}>Красный луч входит сверху, снизу или сбоку и выжигает случайную строку или столбец целиком.</Text></Text>
            <Text style={{ color: C.text, fontSize: 13, lineHeight: 18 }}><Text style={{ fontWeight: '800' }}>💣 Бомба.</Text> <Text style={{ color: C.muted }}>Падает на случайную клетку и уничтожает всё в квадрате 3×3 вокруг неё.</Text></Text>
            <Text style={{ color: C.text, fontSize: 13, lineHeight: 18 }}><Text style={{ fontWeight: '800' }}>♝ Снайпер.</Text> <Text style={{ color: C.muted }}>Слон выходит на случайную диагональ и сбивает каждый символ на своём пути.</Text></Text>
          </View>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 10, lineHeight: 17 }}>Катастрофы рушат чужие линии и открывают окна для победы — но могут снести и твою заготовку. Следи за красным счётчиком ходов.</Text>
        </Panel>
        <View style={{ gap: 12, marginTop: 18 }}>
          <NeonButton icon="▶" title="Играть" sub="выбор режима и первого хода" tone="mix" onPress={() => router.push('/setup')} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><NeonButton small icon="⚙" title="Настройки" tone="ghost" onPress={() => router.push('/settings')} /></View>
            <View style={{ flex: 1 }}><NeonButton small icon="🏆" title="Рекорды" tone="ghost" onPress={() => router.push('/records')} /></View>
          </View>
          <View style={{ marginTop: 8 }}>
            <NeonButton small icon="⏻" title="Выход" tone="o" onPress={() => setExitAsk(true)} />
          </View>
        </View>
        <Panel style={{ marginTop: 14, paddingVertical: 12 }}>
          <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center' }}>
            Партий: <Text style={{ color: C.text, fontWeight: '700' }}>{stats.total}</Text>
            {'  •  '}Побед X: <Text style={{ color: C.x, fontWeight: '700' }}>{stats.x}</Text>
            {'  •  '}Побед O: <Text style={{ color: C.o, fontWeight: '700' }}>{stats.o}</Text>
            {'  •  '}Ничьих: <Text style={{ color: C.amber, fontWeight: '700' }}>{stats.draw}</Text>
          </Text>
        </Panel>
        <Text style={{ color: C.grid, textAlign: 'center', marginTop: 18, fontSize: 11 }}>X_Evolution_O • v1.2.0 • Expo SDK 58</Text>
      </ScrollView>
      <ConfirmDialog visible={exitAsk} title="Выйти из X_Evolution_O?" text="Прогресс настроек и истории сохранён." confirmLabel="Выйти" cancelLabel="Остаться" onConfirm={doExit} onCancel={() => setExitAsk(false)} />
      <ConfirmDialog visible={exitInfo} title="Как выйти на iOS" text="Сверните приложение свайпом вверх — система сохранит состояние." confirmLabel="Понятно" cancelLabel="Назад" tone="mix" onConfirm={() => setExitInfo(false)} onCancel={() => setExitInfo(false)} />
    </View>
  );
}