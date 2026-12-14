import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { posterFont } from '@/constants/surfaces';

export function OutsideMasthead({ title = 'OUTSIDE', color = '#163DB5' }: { title?: string; color?: string }) {
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(280);
  const size = Math.min(44, width / Math.max(3.25, title.length * 0.6));
  return <View style={styles.wrap} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    <Text accessibilityRole="header" adjustsFontSizeToFit={fontScale <= 1.3} numberOfLines={fontScale > 1.3 ? undefined : 1} minimumFontScale={0.6} style={[styles.title, { color, fontSize: size, lineHeight: size * 1.25 }]}>{title}</Text>
  </View>;
}
const styles = StyleSheet.create({
  wrap: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  title: { flex: 1, minWidth: 0, fontFamily: posterFont, fontWeight: '900', textAlign: 'left', letterSpacing: -1, includeFontPadding: false },
});
