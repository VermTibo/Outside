import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { View } from 'react-native';

const pages: { name: string; title: string; icon: SymbolViewProps['name'] }[] = [
  { name: 'index', title: 'Today', icon: { ios: 'house', android: 'home', web: 'home' } },
  { name: 'forecast', title: 'Forecast', icon: { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' } },
  { name: 'plan', title: 'Plan', icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' } },
  { name: 'sunny', title: 'Sunny', icon: { ios: 'sun.max', android: 'sunny', web: 'sunny' } },
  { name: 'profile', title: 'Profile', icon: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' } },
];

export default function TabLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: '#163DB5',
    tabBarInactiveTintColor: '#586475',
    tabBarShowLabel: false,
    tabBarStyle: { minHeight: 64, backgroundColor: '#F4EBD3', borderTopColor: '#E1DAC9', borderTopWidth: 1, elevation: 0 },
    tabBarItemStyle: { paddingVertical: 8 },
    tabBarHideOnKeyboard: true,
  }}>
    {pages.map(({ name, title, icon }) => <Tabs.Screen key={name} name={name} options={{ title, tabBarAccessibilityLabel: title,
      tabBarIcon: ({ focused, color }) => <View style={{ width: 52, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: focused ? '#F5E6B8' : 'transparent' }}><SymbolView name={icon} tintColor={color} size={26} /></View>,
    }} />)}
  </Tabs>;
}
