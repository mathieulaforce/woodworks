import { Tabs } from 'expo-router/tabs';
import { Text, type ColorValue } from 'react-native';
import { colors } from '../../lib/theme';

const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.fg,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('☑') }} />
      <Tabs.Screen name="measure" options={{ title: 'Measure', tabBarIcon: icon('📏') }} />
      <Tabs.Screen name="shopping" options={{ title: 'Shopping', tabBarIcon: icon('🛒') }} />
    </Tabs>
  );
}
