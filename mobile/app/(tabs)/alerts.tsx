import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { COLORS } from '@/lib/theme';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(() => {
    api.listAlerts().then(setAlerts).catch(console.error);

    const socket = getSocket();
    const handler = (alert: any) => setAlerts(prev => [alert, ...prev]);
    socket.on('alert:new', handler);
    return () => { socket.off('alert:new', handler); };
  }, []);

  const handlePress = async (alert: any) => {
    if (!alert.isRead) {
      try { await api.markAlertRead(alert.id); } catch {}
      setAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, isRead: true } : a));
    }
    if (alert.animalId) router.push(`/animal/${alert.animalId}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.cream }}>
      <FlatList
        data={alerts}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ padding: 12 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', padding: 40 }}>
            <Text style={{ fontSize: 40 }}>🌿</Text>
            <Text style={{ color: COLORS.ink2, marginTop: 8 }}>Henüz uyarı yok</Text>
          </View>
        }
        renderItem={({ item }) => {
          const color = item.severity === 'critical' ? COLORS.clay :
                        item.severity === 'warning' ? COLORS.amber : COLORS.moss;
          const icon = item.alertType?.includes('geofence') ? 'warning' :
                       item.alertType?.includes('battery') ? 'battery-half' :
                       item.alertType?.includes('motion') || item.alertType?.includes('fall') ? 'pulse' : 'information-circle';
          return (
            <TouchableOpacity
              style={[styles.card, !item.isRead && { backgroundColor: COLORS.claySoft + '40' }]}
              onPress={() => handlePress(item)}
            >
              <View style={[styles.iconCircle, { backgroundColor: color }]}>
                <Ionicons name={icon as any} size={16} color="white" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>
                  {item.createdAt ? formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: tr }) : ''}
                </Text>
              </View>
              {!item.isRead && <View style={styles.dot} />}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'white', marginBottom: 6,
    padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.line
  },
  iconCircle: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center'
  },
  message: { fontSize: 13, color: COLORS.ink1, lineHeight: 18 },
  time: { fontSize: 10, color: COLORS.ink3, marginTop: 2, fontFamily: 'monospace' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.clay }
});
