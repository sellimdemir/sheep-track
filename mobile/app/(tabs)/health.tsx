import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function HealthScreen() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const load = () => {
      api.listAnimals().then(setAnimals).catch(() => {});
      api.getStats().then(setStats).catch(() => {});
    };
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const sick = animals.filter(a => a.healthStatus === 'sick');
  const suspicious = animals.filter(a => a.healthStatus === 'suspicious');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.cream }} contentContainerStyle={{ padding: 12 }}>
      <View style={styles.row}>
        <StatCard label="Sağlıklı" value={(stats?.active_animals ?? 0) - sick.length - suspicious.length} color={COLORS.moss} />
        <StatCard label="Şüpheli" value={suspicious.length} color={COLORS.amber} />
        <StatCard label="Hasta" value={sick.length} color={COLORS.clay} />
      </View>

      {(sick.length > 0 || suspicious.length > 0) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dikkat Gereken Hayvanlar</Text>
          {[...sick, ...suspicious].map(a => (
            <TouchableOpacity
              key={a.id}
              style={styles.itemCard}
              onPress={() => router.push(`/animal/${a.id}`)}
            >
              <Text style={{ fontSize: 26 }}>{a.species === 'Keçi' ? '🐐' : '🐑'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'monospace', fontWeight: '700' }}>{a.tagId}</Text>
                <Text style={{ fontSize: 11, color: COLORS.ink3 }}>{a.species} · {a.breed}</Text>
              </View>
              <View style={{
                backgroundColor: a.healthStatus === 'sick' ? COLORS.claySoft : COLORS.amberSoft,
                paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4
              }}>
                <Text style={{
                  color: a.healthStatus === 'sick' ? COLORS.clay : COLORS.amber,
                  fontSize: 10, fontWeight: '700', textTransform: 'uppercase'
                }}>
                  {a.healthStatus === 'sick' ? 'Hasta' : 'Şüpheli'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {sick.length === 0 && suspicious.length === 0 && (
        <View style={[styles.section, { alignItems: 'center', padding: 30 }]}>
          <Text style={{ fontSize: 40 }}>🌿</Text>
          <Text style={{ color: COLORS.ink2, marginTop: 8 }}>Sürün sağlıklı!</Text>
        </View>
      )}
    </ScrollView>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.statCard, { borderColor: COLORS.line }]}>
      <Text style={{ fontSize: 10, color: COLORS.ink3, textTransform: 'uppercase', fontWeight: '700' }}>{label}</Text>
      <Text style={{ fontSize: 28, fontWeight: '700', color }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: {
    flex: 1, backgroundColor: 'white', padding: 12,
    borderRadius: 8, borderWidth: 1
  },
  section: {
    backgroundColor: 'white', borderRadius: 8, borderWidth: 1,
    borderColor: COLORS.line, padding: 12, marginBottom: 12
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10, color: COLORS.ink1 },
  itemCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.line
  }
});
