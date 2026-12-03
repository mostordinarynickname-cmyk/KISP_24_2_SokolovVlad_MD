import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
export const C = {
  bg: '#070b16', surface: '#0d1424', surface2: '#131c33', grid: '#1c2a4a',
  x: '#22d3ee', xDeep: '#0891b2', o: '#ff3d81', oDeep: '#be185d',
  acid: '#a3e635', amber: '#fbbf24', info: '#60a5fa', danger: '#f87171',
  text: '#e8eefc', muted: '#8fa3c8',
};
export function XMark({ size, color = C.x }: { size: number; color?: string }) {
  const bar = { position: 'absolute' as const, width: size, height: Math.max(3, size * 0.16), borderRadius: size, backgroundColor: color, shadowColor: color, shadowOpacity: 0.9, shadowRadius: size * 0.2, shadowOffset: { width: 0, height: 0 } };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </View>
  );
}
export function OMark({ size, color = C.o }: { size: number; color?: string }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(3, size * 0.16), borderColor: color, shadowColor: color, shadowOpacity: 0.9, shadowRadius: size * 0.2, shadowOffset: { width: 0, height: 0 } }} />;
}
export function Mark({ p, size }: { p: 'X' | 'O'; size: number }) {
  return p === 'X' ? <XMark size={size} /> : <OMark size={size} />;
}
const GLYPHS = [
  { left: '6%', top: '10%', s: 44, t: 'X' as const, d: 9000, dx: 26, dy: -34 },
  { left: '78%', top: '16%', s: 34, t: 'O' as const, d: 11000, dx: -30, dy: 26 },
  { left: '12%', top: '62%', s: 30, t: 'O' as const, d: 8000, dx: 34, dy: 20 },
  { left: '82%', top: '58%', s: 48, t: 'X' as const, d: 12000, dx: -24, dy: -30 },
  { left: '46%', top: '84%', s: 26, t: 'X' as const, d: 7500, dx: 20, dy: -22 },
];
export function Backdrop({ calm = false }: { calm?: boolean }) {
  const vals = useRef(GLYPHS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (calm) return;
    const loops = vals.map((v, i) => Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: GLYPHS[i].d, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: GLYPHS[i].d, useNativeDriver: true }),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [calm, vals]);
  const orbs = [
    { left: -130, top: -130, color: C.x },
    { right: -150, top: '32%', color: C.o },
    { left: '18%', bottom: -170, color: C.acid },
  ];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {Array.from({ length: 14 }, (_, i) => <View key={'v' + i} style={{ position: 'absolute', left: `${i * 7.4}%`, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(34,211,238,0.05)' }} />)}
      {Array.from({ length: 14 }, (_, i) => <View key={'h' + i} style={{ position: 'absolute', top: `${i * 7.4}%`, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,61,129,0.04)' }} />)}
      {orbs.map((o, i) => (
        <View key={i} style={{ position: 'absolute', ...o, width: 340, height: 340, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 340, height: 340, borderRadius: 170, backgroundColor: o.color, opacity: 0.05 }} />
          <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: o.color, opacity: 0.07 }} />
          <View style={{ width: 130, height: 130, borderRadius: 65, backgroundColor: o.color, opacity: 0.1 }} />
        </View>
      ))}
      {!calm && GLYPHS.map((g, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: g.left as any, top: g.top as any, opacity: vals[i].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.06, 0.16, 0.06] }), transform: [{ translateX: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, g.dx] }) }, { translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [0, g.dy] }) }] }}>
          <Mark p={g.t} size={g.s} />
        </Animated.View>
      ))}
    </View>
  );
}
export function Panel({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.grid, borderRadius: 18, padding: 16 }, style]}>{children}</View>;
}
export function Chip({ label, color }: { label: string; color: string }) {
  return <View style={{ backgroundColor: color + '22', borderWidth: 1, borderColor: color, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Text style={{ color, fontSize: 12, fontWeight: '700' }}>{label}</Text></View>;
}
export function NeonButton({ title, sub, onPress, tone = 'mix', small = false, icon }: { title: string; sub?: string; onPress: () => void; tone?: 'x' | 'o' | 'mix' | 'ghost'; small?: boolean; icon?: string }) {
  const grad: Record<string, [string, string]> = { x: ['#0e7490', '#164e63'], o: ['#9d174d', '#831843'], mix: ['#0891b2', '#be185d'], ghost: ['#131c33', '#0d1424'] };
  const border: Record<string, string> = { x: C.x, o: C.o, mix: C.info, ghost: C.grid };
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.9 : 1, borderRadius: 16, borderWidth: 1, borderColor: border[tone], overflow: 'hidden', shadowColor: border[tone], shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 })}>
      <LinearGradient colors={grad[tone]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: small ? 12 : 16 }}>
        {icon ? <Text style={{ fontSize: 18 }}>{icon}</Text> : null}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: small ? 15 : 18 }}>{title}</Text>
          {sub ? <Text style={{ color: 'rgba(232,238,252,0.75)', fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
        </View>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 18 }}>›</Text>
      </LinearGradient>
    </Pressable>
  );
}
export function ConfirmDialog({ visible, title, text, confirmLabel = 'Подтвердить', cancelLabel = 'Отмена', tone = 'o', onConfirm, onCancel }: { visible: boolean; title: string; text: string; confirmLabel?: string; cancelLabel?: string; tone?: 'x' | 'o' | 'mix' | 'ghost'; onConfirm: () => void; onCancel: () => void }) {
  if (!visible) return null;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,11,22,0.88)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Panel style={{ width: '100%', maxWidth: 360, gap: 12 }}>
        <Text style={{ color: C.text, fontSize: 18, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center' }}>{text}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><NeonButton small title={confirmLabel} tone={tone} onPress={onConfirm} /></View>
          <View style={{ flex: 1 }}><NeonButton small title={cancelLabel} tone="ghost" onPress={onCancel} /></View>
        </View>
      </Panel>
    </View>
  );
}