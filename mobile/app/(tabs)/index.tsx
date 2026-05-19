import { useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polygon, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { COLORS } from '@/lib/theme';

const HOME = { latitude: 40.372100, longitude: 39.833367, latitudeDelta: 0.005, longitudeDelta: 0.005 };

export default function MapScreen() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [fences, setFences] = useState<any[]>([]);

  useEffect(() => {
    api.liveLocations().then(setAnimals).catch(console.error);
    api.listGeofences().then(setFences).catch(console.error);

    const socket = getSocket();
    const handler = (data: any) => {
      setAnimals(prev => prev.map(a =>
        a.id === data.animal_id
          ? { ...a, lastLat: data.lat, lastLng: data.lng, batteryLevel: data.battery, insideGeofence: data.inside_geofence }
          : a
      ));
    };
    socket.on('location:update', handler);
    return () => { socket.off('location:update', handler); };
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={HOME}
        mapType="hybrid"
      >
        {fences.map(f => {
          if (f.fenceType === 'polygon') {
            const coords = (f.geometry as [number, number][]).map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
            return (
              <Polygon
                key={f.id}
                coordinates={coords}
                strokeColor={f.color}
                fillColor={`${f.color}22`}
                strokeWidth={2}
              />
            );
          }
          const geom = f.geometry;
          return (
            <Circle
              key={f.id}
              center={{ latitude: geom.center[1], longitude: geom.center[0] }}
              radius={geom.radius_m}
              strokeColor={f.color}
              fillColor={`${f.color}22`}
              strokeWidth={2}
            />
          );
        })}

        {animals.map(a => a.lastLat && a.lastLng && (
          <Marker
            key={a.id}
            coordinate={{ latitude: a.lastLat, longitude: a.lastLng }}
            onPress={() => router.push(`/animal/${a.id}`)}
            title={a.tagId}
            description={`${a.species} · %${a.batteryLevel}`}
          >
            <View style={[
              styles.marker,
              !a.insideGeofence && styles.markerOutside,
              a.batteryLevel < 25 && styles.markerLowBat,
              a.healthStatus === 'sick' && styles.markerSick
            ]}>
              <Text style={{ fontSize: 16 }}>{a.species === 'Keçi' ? '🐐' : '🐑'}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <View style={styles.legend}>
        <Text style={styles.legendText}>🐑 {animals.length} hayvan canlı</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  marker: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: COLORS.moss,
    borderWidth: 3, borderColor: 'white',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }
  },
  markerOutside: { backgroundColor: COLORS.clay },
  markerLowBat: { backgroundColor: COLORS.amber },
  markerSick: { backgroundColor: '#7c2d12' },
  legend: {
    position: 'absolute', top: 12, right: 12,
    backgroundColor: 'white',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 2 },
    elevation: 3
  },
  legendText: { fontSize: 12, fontWeight: '600', color: COLORS.ink1 }
});
