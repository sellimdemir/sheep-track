import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.moss,
        tabBarInactiveTintColor: COLORS.ink3,
        tabBarStyle: { backgroundColor: 'white', borderTopColor: COLORS.line },
        headerStyle: { backgroundColor: 'white', borderBottomColor: COLORS.line, borderBottomWidth: 1 },
        headerTitleStyle: { fontWeight: '600', fontSize: 18 }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Harita',
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="animals"
        options={{
          title: 'Sürü',
          tabBarIcon: ({ color, size }) => <Ionicons name="paw" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="health"
        options={{
          title: 'Sağlık',
          tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={color} />
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Uyarılar',
          tabBarIcon: ({ color, size }) => <Ionicons name="notifications" size={size} color={color} />
        }}
      />
    </Tabs>
  );
}
