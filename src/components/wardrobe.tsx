import { Pressable, StyleSheet, Text, View } from 'react-native';
import { accessories, wears } from '@/lib/collection';
import { softColors } from '@/constants/surfaces';
import { useCollection } from './collection-provider';
import { Disclosure } from './disclosure';

export function Wardrobe({ level }: { level: number }) {
  const { data: { hidden }, ready, update, error } = useCollection();
  return <Disclosure title="Sunny’s wardrobe">
    <Text style={styles.note}>Choose what Sunny wears on this device. A raincoat covers the striped outfit on wet days.</Text>
    <View>
      {accessories.map((name, i) => {
        const unlock = i === 0 ? 0 : i + 1;
        const selected = wears(level, unlock, hidden);
        const locked = level < unlock;
        return <Pressable key={name} accessibilityRole="switch" accessibilityLabel={locked ? name + ', unlocks at level ' + unlock : name}
          aria-checked={selected} accessibilityState={{ checked: selected, disabled: locked || !ready }} disabled={locked || !ready}
          style={styles.row} onPress={() => update(data => ({ ...data, hidden: data.hidden.includes(unlock)
            ? data.hidden.filter(n => n !== unlock) : [...data.hidden, unlock] }))}>
          <Text style={styles.item}>{name}</Text>
          <Text style={[styles.note, selected && styles.selected]}>{locked ? 'Level ' + unlock : selected ? 'On' : 'Off'}</Text>
        </Pressable>;
      })}
    </View>
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.note}>{error}</Text>}
  </Disclosure>;
}
const styles = StyleSheet.create({
  row: { paddingVertical: 12, minHeight: 52, borderTopWidth: 1, borderColor: softColors.border, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  item: { flexGrow: 1, flexBasis: 140, fontSize: 16, color: '#172B49', fontWeight: '500' },
  note: { color: '#536074', fontSize: 15, lineHeight: 22 },
  selected: { color: '#163DB5', fontWeight: '700' },
});
