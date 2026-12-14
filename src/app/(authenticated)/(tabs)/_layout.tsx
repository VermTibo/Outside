import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { softColors } from '@/constants/surfaces';

const pages: { name: string; title: string; icon: SymbolViewProps['name'] }[] = [
  { name: 'index', title: 'Today', icon: { ios: 'house', android: 'home', web: 'home' } },
  { name: 'forecast', title: 'Forecast', icon: { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' } },
  { name: 'plan', title: 'Plan', icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' } },
  { name: 'sunny', title: 'Sunny', icon: { ios: 'sun.max', android: 'sunny', web: 'sunny' } },
  { name: 'profile', title: 'Profile', icon: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' } },
];

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();

  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: '#163DB5',
    tabBarInactiveTintColor: '#586475',
    tabBarShowLabel: true,
    tabBarLabelPosition: 'below-icon',
    tabBarStyle: [styles.bar, { height: 64 + bottom }],
    tabBarIconStyle: styles.iconSlot,
    tabBarLabel: ({ color, focused, children }) => (
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        maxFontSizeMultiplier={1.2}
        style={[styles.label, { color }, focused && styles.selectedLabel]}>
        {children}
      </Text>
    ),
    tabBarHideOnKeyboard: true,
  }}>
    {pages.map(({ name, title, icon }) => (
      <Tabs.Screen key={name} name={name} options={{
        title,
        tabBarAccessibilityLabel: title,
        tabBarIcon: ({ focused, color }) => (
          <View style={[styles.icon, focused && styles.selectedIcon]}>
            <SymbolView name={icon} tintColor={color} size={24} />
          </View>
        ),
      }} />
    ))}
  </Tabs>;
}

const styles = StyleSheet.create({
  bar: { backgroundColor: '#F4EBD3', borderTopColor: softColors.border, borderTopWidth: 1, elevation: 0 },
  iconSlot: { width: 48, height: 30, marginVertical: 2 },
  icon: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  selectedIcon: { backgroundColor: softColors.gold },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '500', textAlign: 'center', maxWidth: '100%' },
  selectedLabel: { fontWeight: '700' },
});
