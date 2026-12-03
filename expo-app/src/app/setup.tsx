import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Difficulty } from '@/game/engine';
import { makeSetup, resolveSymbols } from '@/game/setup';
import type { FirstRule, Mode, SetupParams } from '@/game/setup';
import { loadSettings } from '@/game/storage';
import { Backdrop, C, Mark, NeonButton, Panel } from '@/game/ui';
function Seg<T extends string>({ value, options, onChange, color }: { value: T; options: [T, string][]; onChange: (v: T) => void; color: string }) {
  return (
    <View style={{ gap: 8 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: value === v ? color : C.grid, backgroundColor: value === v ? color + '22' : C.surface2 }}>
          <Text style={{ color: value === v ? color : C.muted, fontWeight: '700', fontSize: 13 }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export default function SetupScreen() {
  const [mode, setMode] = useState<Mode>('pvai');
  const [rule, setRule] = useState<FirstRule>('host');
  const [diff, setDiff] = useState<Difficulty>('medium');
  const [tossing, setTossing] = useState(false);
  const [flip, setFlip] = useState(false);
  const [revealed, setRevealed] = useState<SetupParams | null>(null);
  const locked = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    loadSettings().then((s) => { setMode(s.lastMode); setRule(s.firstRule); setDiff(s.difficulty); });
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => { loop.stop(); timers.current.forEach(clearTimeout); };
  }, [pulse]);
  const start = () => {
    if (locked.current) return;
    locked.current = true;
    if (rule === 'host') {
      const p = makeSetup(mode, rule, diff);
      router.push({ pathname: '/game', params: { ...p } });
      return;
    }
    setTossing(true);
    const iv = setInterval(() => setFlip((f) => !f), 80);
    timers.current.push(setTimeout(() => {
      clearInterval(iv);
      const sy = resolveSymbols('random');
      const p: SetupParams = { mode, firstRule: rule, difficulty: diff, p1Symbol: sy.p1, p2Symbol: sy.p2 };
      setTossing(false);
      setRevealed(p);
      timers.current.push(setTimeout(() => router.push({ pathname: '/game', params: { ...p } }), 600));
    }, 1200));
  };
  const cardSymbol = (who: 'P1' | 'P2'): 'X' | 'O' | null => {
    if (revealed) return who === 'P1' ? revealed.p1Symbol : revealed.p2Symbol;
    if (rule === 'host') return who === 'P1' ? 'X' : 'O';
    if (tossing) return (who === 'P1') === flip ? 'X' : 'O';
    return null;
  };
  const card = (who: 'P1' | 'P2') => {
    const sym = cardSymbol(who);
    const title = who === 'P1' ? 'Игрок 1 (хост)' : mode === 'pvai' ? 'Игрок 2 (ИИ)' : 'Игрок 2';
    const isX = sym === 'X';
    return (
      <Panel style={{ flex: 1, alignItems: 'center', gap: 10, borderColor: revealed && isX ? C.acid : C.grid }}>
        <Text style={{ color: C.muted, fontSize: 12, fontWeight: '700' }}>{title}</Text>
        {sym ? <Mark p={sym} size={44} /> : (
          <Animated.Text style={{ fontSize: 40, fontWeight: '900', color: C.amber, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }}>?</Animated.Text>
        )}
        <Text style={{ color: revealed && isX ? C.acid : C.muted, fontSize: 11 }}>
          {revealed ? (isX ? 'ходит первым' : 'ходит вторым') : rule === 'host' ? (who === 'P1' ? 'ходит первым' : 'ходит вторым') : 'жребий при запуске'}
        </Text>
      </Panel>
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop calm />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 10 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8 }}><Text style={{ color: C.muted, fontSize: 20 }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 18, marginLeft: 8 }}>Настройка партии</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} indicatorStyle="white">
        <Panel>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Режим игры</Text>
          <Seg<Mode> value={mode} color={C.info} onChange={setMode} options={[['pvai', 'Одиночная • Player vs AI'], ['pvp', 'Совместная • Player vs Player']]} />
        </Panel>
        <Panel>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Кто ходит первым</Text>
          <Seg<FirstRule> value={rule} color={C.x} onChange={setRule} options={[['host', 'Хост • Игрок 1 всегда первый'], ['random', 'Рандом • жребий решает символы']]} />
        </Panel>
        {mode === 'pvai' && (
          <Panel>
            <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Сложность ИИ</Text>
            <Seg<Difficulty> value={diff} color={C.o} onChange={setDiff} options={[['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']]} />
          </Panel>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>{card('P1')}{card('P2')}</View>
        <NeonButton icon="▶" title={tossing ? 'Жребий…' : 'Начать партию'} sub={rule === 'random' ? 'символы распределит монета' : 'Игрок 1 получает X'} tone="mix" onPress={start} />
      </ScrollView>
    </View>
  );
}