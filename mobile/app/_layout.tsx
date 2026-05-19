import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { getSocket } from '@/lib/socket';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

export default function RootLayout() {
  useEffect(() => {
    // Bildirim izni iste
    Notifications.requestPermissionsAsync();

    // WebSocket dinleyici
    const socket = getSocket();
    socket.on('alert:new', async (alert: any) => {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: alert.severity === 'critical' ? '🚨 Kritik Uyarı' : '⚠️ Uyarı',
          body: alert.message,
          data: { animalId: alert.animalId }
        },
        trigger: null
      });
    });

    return () => { socket.off('alert:new'); };
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="animal/[id]" options={{ presentation: 'card', headerShown: true, title: 'Hayvan Profili' }} />
      </Stack>
    </>
  );
}
