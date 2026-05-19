import { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { COLORS } from '@/lib/theme';

export default function AnimalsScreen() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.listAnimals().then(setAnimals).catch(console.error);
    const interval = setInterval(() => api.listAnimals().then(setAnimals).catch(() => {}), 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = animals.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return a.tagId.toLowerCase().includes(q) ||
           (a.species || '').toLowerCase().includes(q) ||
           (a.breed || '').toLowerCase().includes(q);
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={COLORS.ink3} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Etiket, tür veya ırk ara…"
          style={styles.searchInput}
          placeholderTextColor={COLORS.ink3}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/animal/${item.id}`)}
          >
            <View style={[
              styles.avatar,
              !item.insideGeofence && { borderColor: COLORS.clay, backgroundColor: COLORS.claySoft },
              item.batteryLevel < 25 && { borderColor: COLORS.amber }
            ]}>
              <Text style={{ fontSize: 20 }}>{item.species === 'Keçi' ? '🐐' : '🐑'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tag}>{item.tagId}</Text>
              <Text style={styles.meta}>{item.species} · {item.breed} · {item.gender}</Text>
              <View style={styles.badges}>
                {!item.insideGeofence && <Badge color={COLORS.clay} text="Çit dışı" />}
                {item.healthStatus !== 'healthy' && (
                  <Badge color={item.healthStatus === 'sick' ? COLORS.clay : COLORS.amber}
                    text={item.healthStatus === 'sick' ? 'Hasta' : 'Şüpheli'} />
                )}
              </View>
            </View>
            <View style={styles.battery}>
              <Ionicons name="battery-half" size={14}
                color={item.batteryLevel < 25 ? COLORS.clay : item.batteryLevel < 50 ? COLORS.amber : COLORS.ink2} />
              <Text style={{
                fontSize: 13, fontWeight: '600',
                color: item.batteryLevel < 25 ? COLORS.clay : item.batteryLevel < 50 ? COLORS.amber : COLORS.ink2
              }}>%{item.batteryLevel}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

function Badge({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ backgroundColor: `${color}20`, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 }}>
      <Text style={{ color, fontSize: 9, fontWeight: '700', textTransform: 'uppercase' }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.cream },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'white', margin: 12, padding: 10,
    borderRadius: 8, borderWidth: 1, borderColor: COLORS.line
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink1 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'white', marginHorizontal: 12, marginBottom: 8,
    padding: 12, borderRadius: 8, borderWidth: 1, borderColor: COLORS.line
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.cream, borderWidth: 2, borderColor: COLORS.line,
    alignItems: 'center', justifyContent: 'center'
  },
  tag: { fontFamily: 'monospace', fontSize: 13, fontWeight: '700', color: COLORS.ink1 },
  meta: { fontSize: 11, color: COLORS.ink3, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 4, marginTop: 4 },
  battery: { flexDirection: 'row', alignItems: 'center', gap: 4 }
});
