import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ownerLabel } from '@/game/setup';
import { clearHistory, loadHistory } from '@/game/storage';
import type { GameRecord } from '@/game/storage';
import { Backdrop, C, Chip, ConfirmDialog, NeonButton, Panel } from '@/game/ui';
const pad = (n: number) => n.toString().padStart(2, '0');
const fmt = (ts: number) => { const d = new Date(ts); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export default function RecordsScreen() {
  const [list, setList] = useState<GameRecord[]>([]);
  const [confirm, setConfirm] = useState(false);
  const reload = () => loadHistory().then(setList);
  useEffect(() => { reload(); }, []);
  const x = list.filter((r) => r.winner === 'X').length;
  const o = list.filter((r) => r.winner === 'O').length;
  const draw = list.filter((r) => r.winner === 'draw').length;
  const boom = list.reduce((s, r) => s + (r.disasters ?? 0), 0);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop calm />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 10 }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8 }}><Text style={{ color: C.muted, fontSize: 20 }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 18, marginLeft: 8 }}>Рекорды и история</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} indicatorStyle="white">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([['Всего', list.length, C.text], ['Побед X', x, C.x], ['Побед O', o, C.o], ['Ничьих', draw, C.amber]] as [string, number, string][]).map(([label, val, color]) => (
            <Panel key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 12 }}>
              <Text style={{ color, fontSize: 22, fontWeight: '900' }}>{val}</Text>
              <Text style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{label}</Text>
            </Panel>
          ))}
        </View>
        <Panel style={{ paddingVertical: 10, borderColor: C.danger }}>
          <Text style={{ color: C.danger, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>⚡ Катастроф пережито во всех партиях: {boom}</Text>
        </Panel>
        {list.length === 0 ? (
          <Panel style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
            <Text style={{ fontSize: 36 }}>🎮</Text>
            <Text style={{ color: C.muted, textAlign: 'center' }}>Пока нет партий — сыграй первую!</Text>
            <NeonButton small title="Играть" tone="mix" onPress={() => router.push('/setup')} />
          </Panel>
        ) : list.map((r) => (
          <Panel key={r.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 13, fontWeight: '600' }}>{fmt(r.ts)}</Text>
              <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{r.moves} ходов • поле {r.size}×{r.size}{(r.disasters ?? 0) > 0 ? ` • ⚡ ${r.disasters}` : ''}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <Chip label={r.mode === 'pvai' ? 'ИИ' : '2 игрока'} color={C.info} />
              <Chip label={r.firstRule === 'host' ? 'хост' : 'жребий'} color={C.muted} />
              <Chip label={r.winner === 'draw' ? 'Ничья' : `Победа ${r.winner} • ${r.winnerOwner ? ownerLabel(r.mode, r.winnerOwner) : ''}`} color={r.winner === 'X' ? C.x : r.winner === 'O' ? C.o : C.amber} />
            </View>
          </Panel>
        ))}
        {list.length > 0 && <NeonButton small title="Очистить историю" tone="ghost" onPress={() => setConfirm(true)} />}
      </ScrollView>
      <ConfirmDialog visible={confirm} title="Удалить все записи?" text="История и счётчики обнулятся безвозвратно." confirmLabel="Да, удалить" onConfirm={async () => { await clearHistory(); setConfirm(false); reload(); }} onCancel={() => setConfirm(false)} />
    </View>
  );
}