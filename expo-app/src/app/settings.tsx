import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Difficulty } from '@/game/engine';
import type { FirstRule, Mode } from '@/game/setup';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/game/storage';
import type { AppSettings } from '@/game/storage';
import { Backdrop, C, NeonButton, Panel } from '@/game/ui';
function Seg<T extends string>({ value, options, onChange, color }: { value: T; options: [T, string][]; onChange: (v: T) => void; color: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: value === v ? color : C.grid, backgroundColor: value === v ? color + '22' : C.surface2, alignItems: 'center' }}>
          <Text style={{ color: value === v ? color : C.muted, fontWeight: '700', fontSize: 12 }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export default function SettingsScreen() {
  const [s, setS] = useState<AppSettings>(DEFAULT_SETTINGS);
  useEffect(() => { loadSettings().then(setS); }, []);
  const update = (patch: Partial<AppSettings>) => { const next = { ...s, ...patch }; setS(next); saveSettings(next); };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop calm />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 10 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8 }}><Text style={{ color: C.muted, fontSize: 20 }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 18, marginLeft: 8 }}>Настройки</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} indicatorStyle="white">
        <Panel>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Сложность ИИ по умолчанию</Text>
          <Seg<Difficulty> value={s.difficulty} color={C.info} onChange={(v) => update({ difficulty: v })} options={[['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']]} />
        </Panel>
        <Panel>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Кто первый по умолчанию</Text>
          <Seg<FirstRule> value={s.firstRule} color={C.x} onChange={(v) => update({ firstRule: v })} options={[['host', 'Хост'], ['random', 'Рандом']]} />
        </Panel>
        <Panel>
          <Text style={{ color: C.text, fontWeight: '700', marginBottom: 10 }}>Режим по умолчанию</Text>
          <Seg<Mode> value={s.lastMode} color={C.o} onChange={(v) => update({ lastMode: v })} options={[['pvai', 'Player vs AI'], ['pvp', 'Player vs Player']]} />
        </Panel>
        <Panel style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: C.text, fontWeight: '700' }}>Вибрация</Text>
            <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Отклик на ходы, рост поля и победы</Text>
          </View>
          <Switch value={s.haptics} onValueChange={(v) => update({ haptics: v })} trackColor={{ false: C.grid, true: C.xDeep }} thumbColor={s.haptics ? C.x : C.muted} />
        </Panel>
        <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center' }}>Это значения по умолчанию для экрана настройки партии; выбор внутри партии их не перезаписывает.</Text>
        <NeonButton small title="Сбросить настройки" tone="ghost" onPress={() => { setS(DEFAULT_SETTINGS); saveSettings(DEFAULT_SETTINGS); }} />
      </ScrollView>
    </View>
  );
}