import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { posterFont } from '@/constants/surfaces';

export function OutsideMasthead({ title = 'OUTSIDE' }: { title?: string }) {
  const [width, setWidth] = useState(280);
  const size = Math.min(56, (width - 64) / Math.max(3.25, title.length * 0.53));
  return <View style={styles.wrap} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6} style={[styles.title, { fontSize: size, lineHeight: size * 1.25 }]}>{title}</Text>
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.sunrise}><View style={styles.sun} /></View>
  </View>;
}
const styles = StyleSheet.create({
  wrap: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  sunrise: { height: 24, width: 48, overflow: 'hidden' },
  sun: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F6C749', backgroundImage: 'linear-gradient(135deg, #FBE9A0, #D99523)' },
  title: { flex: 1, minWidth: 0, fontFamily: posterFont, fontWeight: '900', textAlign: 'left', color: '#163DB5', letterSpacing: -1, includeFontPadding: false },
});
