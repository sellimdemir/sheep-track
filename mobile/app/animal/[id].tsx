import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { COLORS } from '@/lib/theme';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function AnimalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [animal, setAnimal] = useState<any>(null);
  const [imu, setImu] = useState<any[]>([]);
  const [tab, setTab] = useState<'info' | 'imu' | 'health'>('info');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (!id) return;
    api.getAnimal(id).then(a => {
      setAnimal(a);
      setForm({ species: a.species, breed: a.breed, gender: a.gender, weightKg: String(a.weightKg ?? ''), color: a.color ?? '', notes: a.notes ?? '' });
    }).catch(console.error);
    api.getImuHistory(id).then(setImu).catch(console.error);
  }, [id]);

  const save = async () => {
    try {
      const updated = await api.updateAnimal(id!, {
        ...form,
        weightKg: form.weightKg ? parseFloat(form.weightKg) : null
      });
      setAnimal(updated);
      setEditing(false);
      Alert.alert('✓', 'Güncellendi');
    } catch (err: any) {
      Alert.alert('Hata', err.message);
    }
  };

  if (!animal) return <View style={{ padding: 20 }}><Text>Yükleniyor…</Text></View>;

  const anomalyCount = imu.filter(r => r.isAnomaly).length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.cream }}>
      <Stack.Screen options={{ title: animal.tagId }} />

      <View style={styles.header}>
        <Text style={{ fontSize: 56 }}>{animal.species === 'Keçi' ? '🐐' : '🐑'}</Text>
        <Text style={styles.tagId}>{animal.tagId}</Text>
        <Text style={styles.subtitle}>{animal.species} · {animal.breed} · {animal.gender}</Text>
        <View style={[styles.badge, {
          backgroundColor: animal.healthStatus === 'healthy' ? COLORS.mossSoft :
                           animal.healthStatus === 'suspicious' ? COLORS.amberSoft : COLORS.claySoft
        }]}>
          <Text style={{
            color: animal.healthStatus === 'healthy' ? COLORS.moss :
                   animal.healthStatus === 'suspicious' ? COLORS.amber : COLORS.clay,
            fontWeight: '700', fontSize: 11, textTransform: 'uppercase'
          }}>
            {animal.healthStatus === 'healthy' ? 'Sağlıklı' : animal.healthStatus === 'suspicious' ? 'Şüpheli' : 'Hasta'}
          </Text>
        </View>
      </View>

      <View style={styles.tabs}>
        <TabBtn active={tab === 'info'} onPress={() => setTab('info')} icon="information-circle">Bilgiler</TabBtn>
        <TabBtn active={tab === 'imu'} onPress={() => setTab('imu')} icon="pulse">
          IMU {anomalyCount > 0 && <Text style={{ color: COLORS.clay, fontWeight: '800' }}>· {anomalyCount}</Text>}
        </TabBtn>
        <TabBtn active={tab === 'health'} onPress={() => setTab('health')} icon="medkit">Sağlık</TabBtn>
      </View>

      {tab === 'info' && (
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={styles.cardTitle}>Profil</Text>
            <TouchableOpacity onPress={() => editing ? save() : setEditing(true)}>
              <Text style={{ color: COLORS.moss, fontWeight: '700' }}>
                {editing ? 'Kaydet' : 'Düzenle'}
              </Text>
            </TouchableOpacity>
          </View>

          {editing ? (
            <View style={{ gap: 8 }}>
              <EditRow label="Tür" value={form.species} onChange={v => setForm({...form, species: v})} />
              <EditRow label="Irk" value={form.breed} onChange={v => setForm({...form, breed: v})} />
              <EditRow label="Cinsiyet" value={form.gender} onChange={v => setForm({...form, gender: v})} />
              <EditRow label="Ağırlık (kg)" value={form.weightKg} onChange={v => setForm({...form, weightKg: v})} type="numeric" />
              <EditRow label="Renk" value={form.color} onChange={v => setForm({...form, color: v})} />
              <EditRow label="Notlar" value={form.notes} onChange={v => setForm({...form, notes: v})} multiline />
            </View>
          ) : (
            <>
              <Row label="RFID UID"     value={animal.rfidUid || '—'} />
              <Row label="Cihaz ID"     value={animal.deviceId || '—'} />
              <Row label="Doğum Tarihi" value={animal.birthDate ? format(new Date(animal.birthDate), 'd MMM yyyy', { locale: tr }) : '—'} />
              <Row label="Ağırlık"      value={animal.weightKg ? `${animal.weightKg} kg` : '—'} />
              <Row label="Kürk Rengi"   value={animal.color || '—'} />
              <Row label="Pil"          value={`%${animal.batteryLevel}`} />
              <Row label="Sanal Çit"    value={animal.insideGeofence ? 'İçeride' : 'DIŞARIDA!'}
                   valueColor={animal.insideGeofence ? COLORS.moss : COLORS.clay} />
              <Row label="Notlar"       value={animal.notes || '—'} />
            </>
          )}
        </View>
      )}

      {tab === 'imu' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Son IMU Kayıtları</Text>
          {imu.length === 0 ? (
            <Text style={{ color: COLORS.ink3, textAlign: 'center', padding: 20 }}>Henüz veri yok</Text>
          ) : imu.slice(0, 20).map((r: any) => (
            <View key={r.id} style={{
              flexDirection: 'row', justifyContent: 'space-between',
              paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.line
            }}>
              <Text style={{ fontSize: 11, fontFamily: 'monospace', color: COLORS.ink3 }}>
                {format(new Date(r.recordedAt), 'HH:mm:ss')}
              </Text>
              <Text style={{ fontSize: 11, color: COLORS.ink2 }}>{r.activity}</Text>
              <Text style={{ fontSize: 11, fontFamily: 'monospace' }}>|a|={r.accelMag.toFixed(1)}</Text>
              {r.isAnomaly && (
                <View style={{ backgroundColor: COLORS.clay, paddingHorizontal: 4, borderRadius: 3 }}>
                  <Text style={{ color: 'white', fontSize: 9, fontWeight: '800' }}>ANOMALI</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {tab === 'health' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sağlık Kayıtları</Text>
          {(!animal.healthRecords || animal.healthRecords.length === 0) ? (
            <Text style={{ color: COLORS.ink3, textAlign: 'center', padding: 20 }}>Sağlık kaydı yok</Text>
          ) : animal.healthRecords.map((r: any) => (
            <View key={r.id} style={{
              borderWidth: 1, borderColor: COLORS.line, borderRadius: 6,
              padding: 10, marginBottom: 8
            }}>
              <Text style={{ fontWeight: '700', fontSize: 13 }}>{r.title}</Text>
              {r.description && <Text style={{ fontSize: 12, color: COLORS.ink2, marginTop: 2 }}>{r.description}</Text>}
              <Text style={{ fontSize: 10, color: COLORS.ink3, marginTop: 4, fontFamily: 'monospace' }}>
                {format(new Date(r.recordedAt), 'd MMM yyyy', { locale: tr })}
                {r.vetName && ` · ${r.vetName}`}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function TabBtn({ active, onPress, icon, children }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.tabBtn, active && { backgroundColor: COLORS.ink1 }]}
    >
      <Ionicons name={icon} size={14} color={active ? 'white' : COLORS.ink2} />
      <Text style={{ color: active ? 'white' : COLORS.ink2, fontWeight: '600', fontSize: 12 }}>{children}</Text>
    </TouchableOpacity>
  );
}

function Row({ label, value, valueColor }: { label: string; value: any; valueColor?: string }) {
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-between',
      paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COLORS.line
    }}>
      <Text style={{ color: COLORS.ink3, fontSize: 12 }}>{label}</Text>
      <Text style={{ fontWeight: '600', fontSize: 12, color: valueColor || COLORS.ink1 }}>{value}</Text>
    </View>
  );
}

function EditRow({ label, value, onChange, type = 'default', multiline }: any) {
  return (
    <View>
      <Text style={{ color: COLORS.ink3, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType={type}
        multiline={multiline}
        style={{
          borderWidth: 1, borderColor: COLORS.line, borderRadius: 6,
          padding: 8, fontSize: 13,
          minHeight: multiline ? 60 : undefined
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: 'white', alignItems: 'center', padding: 20,
    borderBottomWidth: 1, borderBottomColor: COLORS.line
  },
  tagId: { fontSize: 24, fontWeight: '700', fontFamily: 'monospace', marginTop: 8 },
  subtitle: { fontSize: 13, color: COLORS.ink2, marginTop: 4 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: 8 },
  tabs: {
    flexDirection: 'row', gap: 6, padding: 10,
    backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: COLORS.line
  },
  tabBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6,
    backgroundColor: COLORS.cream
  },
  card: {
    backgroundColor: 'white', margin: 12, padding: 14,
    borderRadius: 8, borderWidth: 1, borderColor: COLORS.line
  },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10 }
});
