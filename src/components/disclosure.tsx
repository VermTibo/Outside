import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, softColors } from '@/constants/surfaces';

/** Keep content mounted so closing a section doesn't discard a draft or answer. */
export function Disclosure({ title, children, lazy = false }: { title: string; children: ReactNode; lazy?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  return <View style={styles.section}>
    <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={expanded} accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} style={styles.heading}>
      <Text style={styles.title}>{title}</Text><Text accessible={false} style={styles.toggle}>{expanded ? '−' : '+'}</Text>
    </Pressable>
    <View style={[styles.content, !expanded && styles.hidden]} accessibilityElementsHidden={!expanded} importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}>{(!lazy || expanded) && children}</View>
  </View>;
}
const styles = StyleSheet.create({
  section: { backgroundColor: softColors.surface, borderRadius: layout.radius, marginTop: 16 },
  heading: { minHeight: 60, paddingVertical: 16, paddingHorizontal: layout.panelPadding, flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1, color: '#163DB5', fontSize: 18, lineHeight: 26, fontWeight: '600' }, toggle: { color: '#163DB5', fontSize: 24, lineHeight: 28 },
  content: { paddingHorizontal: layout.panelPadding, paddingBottom: 20, gap: 16 }, hidden: { display: 'none' },
});
