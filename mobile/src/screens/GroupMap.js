import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Avatar, Logo, ago } from '../components/UI';
import { colors, pinColor } from '../theme';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import { hasForegroundPermission, requestForegroundPermission, watchPosition, startBackground } from '../services/location';
import useRoute from '../hooks/useRoute';
import { ARRIVED_METERS, distanceMeters, formatDistance, formatDuration } from '../utils/geo';
import { say } from '../utils/say';
import api from '../api';

export default function GroupMap({ route: navRoute, navigation }) {
  const { groupId, name } = navRoute.params;
  const { user, token } = useAuth();
  const [group, setGroup] = useState(null);
  const [locs, setLocs] = useState({});
  const [askPermission, setAskPermission] = useState(false);
  const [, tick] = useState(0);
  const map = useRef(null);
  const watcher = useRef(null);
  const socketRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const g = await api.get(`/groups/${groupId}`);
      setGroup(g);
      setLocs((prev) => {
        const next = {};
        g.locations.forEach((l) => { next[l.userId] = l; });
        if (prev[user.id]) next[user.id] = prev[user.id]; // keep my own live position
        return next;
      });
    } catch (e) { say('Error', e.message); navigation.goBack(); }
  }, [groupId]);

  const startSharing = useCallback(async () => {
    watcher.current?.remove();
    watcher.current = await watchPosition((c) => {
      socketRef.current?.emit('location:update', c);
      setLocs((p) => ({ ...p, [user.id]: { userId: user.id, name: user.name, ...c, updatedAt: Date.now() } }));
    });
    startBackground();
  }, [user]);

  // Permission popup, then start sharing
  useEffect(() => {
    hasForegroundPermission().then((ok) => (ok ? startSharing() : setAskPermission(true)));
    return () => watcher.current?.remove();
  }, [startSharing]);

  // Realtime
  useEffect(() => {
    load();
    const s = getSocket(token);
    socketRef.current = s;
    const mine = (d) => d.groupId === groupId;
    const onLoc = (d) => mine(d) && setLocs((p) => ({ ...p, [d.userId]: d }));
    const onReload = (d) => mine(d) && load();
    const onRemoved = (d) => {
      if (!mine(d)) return;
      if (d.userId === user.id) { say('Removed', 'You are no longer in this group.'); navigation.navigate('Home'); }
      else { load(); setLocs((p) => { const n = { ...p }; delete n[d.userId]; return n; }); }
    };
    const onDeleted = (d) => { if (mine(d)) { say('Group closed', 'The admin closed this group.'); navigation.navigate('Home'); } };
    s.on('location:update', onLoc);
    s.on('group:settings', onReload);
    s.on('group:destination', onReload);
    s.on('member:joined', onReload);
    s.on('member:removed', onRemoved);
    s.on('group:deleted', onDeleted);
    s.on('connect', load);
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => {
      s.off('location:update', onLoc);
      s.off('group:settings', onReload);
      s.off('group:destination', onReload);
      s.off('member:joined', onReload);
      s.off('member:removed', onRemoved);
      s.off('group:deleted', onDeleted);
      s.off('connect', load);
      clearInterval(t);
    };
  }, [groupId, load, token]);

  const allow = async () => {
    setAskPermission(false);
    if (await requestForegroundPermission()) startSharing();
    else say('Location off', 'Others will not see you until you allow location in Settings.');
  };

  const points = Object.values(locs);
  const dest = group?.destination || null;
  const me = locs[user.id];
  const route = useRoute(me, dest);

  const fit = () => {
    const pts = points.map((p) => ({ latitude: p.lat, longitude: p.lng }));
    if (dest) pts.push({ latitude: dest.lat, longitude: dest.lng });
    if (pts.length) {
      map.current?.fitToCoordinates(pts, {
        edgePadding: { top: 140, right: 60, bottom: 380, left: 60 }, animated: true,
      });
    }
  };
  const focus = (l) => l && map.current?.animateToRegion({ latitude: l.lat, longitude: l.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 400);

  useEffect(() => { if (points.length || dest) fit(); }, [points.length, dest?.lat, dest?.lng]);

  const canSeeAll = group && (group.isAdmin || group.membersCanSeeAll);

  const destInfo = !dest ? ''
    : !me ? 'Share your location to see the route'
    : distanceMeters(me, dest) < ARRIVED_METERS ? 'You have arrived'
    : route ? `${formatDistance(route.distance)} · ${formatDuration(route.duration)}`
    : `${formatDistance(distanceMeters(me, dest))} away (straight line)`;

  const statusOf = (m, l) => {
    if (m.id !== user.id && !canSeeAll) return 'Hidden';
    if (!l) return ago(undefined);
    const toGo = dest && m.id !== user.id ? ` · ${formatDistance(distanceMeters(l, dest))} to go` : '';
    return `${ago(l.updatedAt)}${toGo}`;
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView ref={map} style={StyleSheet.absoluteFill} provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        showsUserLocation={false} initialRegion={{ latitude: 22.3, longitude: 73.2, latitudeDelta: 8, longitudeDelta: 8 }}>
        {points.map((p) => (
          <Marker key={p.userId} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} description={ago(p.updatedAt)}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: pinColor(p.userId), borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>{(p.name || '?').charAt(0).toUpperCase()}</Text>
            </View>
          </Marker>
        ))}

        {dest && me && (route?.coordinates?.length ? (
          <Polyline coordinates={route.coordinates.map(([la, ln]) => ({ latitude: la, longitude: ln }))}
            strokeWidth={5} strokeColor={colors.accent} />
        ) : (
          <Polyline coordinates={[{ latitude: me.lat, longitude: me.lng }, { latitude: dest.lat, longitude: dest.lng }]}
            strokeWidth={3} strokeColor={colors.accent} lineDashPattern={[10, 10]} />
        ))}

        {dest && (
          <Marker coordinate={{ latitude: dest.lat, longitude: dest.lng }} title={dest.name} description="Destination">
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.danger, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 20 }}>⚑</Text>
            </View>
          </Marker>
        )}
      </MapView>

      <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 16, right: 16, top: 0 }}>
        <View style={s.top}>
          <TouchableOpacity accessibilityLabel="Back" onPress={() => navigation.goBack()} style={{ padding: 8 }}><Text style={{ fontSize: 20, color: colors.ink }}>‹</Text></TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }} numberOfLines={1}>{group?.name || name}</Text>
            {group ? <Text style={{ fontSize: 12, color: colors.muted }}>Code {group.code}</Text> : null}
          </View>
          <TouchableOpacity accessibilityLabel="Settings" onPress={() => navigation.navigate('Settings', { groupId })} style={{ padding: 8 }}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Settings</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={s.sheet}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 12 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>{points.length} on map</Text>
          <TouchableOpacity onPress={fit}><Text style={{ color: colors.accent, fontWeight: '600' }}>{group?.isAdmin ? 'Admin view · Fit all' : 'Fit all'}</Text></TouchableOpacity>
        </View>
        {group && !canSeeAll && <Text style={{ fontSize: 13, color: colors.muted, marginTop: 6 }}>The admin has chosen to keep other members' locations private.</Text>}

        {dest && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: colors.bg }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 18 }}>⚑</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }} numberOfLines={1}>{dest.name}</Text>
              <Text style={{ fontSize: 13, color: colors.muted }}>{destInfo}</Text>
            </View>
          </View>
        )}

        <ScrollView style={{ marginTop: 8 }}>
          {(group?.members || []).map((m) => {
            const l = locs[m.id];
            return (
              <TouchableOpacity key={m.id} onPress={() => focus(l)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
                <Avatar name={m.name} id={m.id} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', fontSize: 16, color: colors.ink }}>{m.name}{m.id === user.id ? ' (You)' : ''}{m.isAdmin ? ' · Admin' : ''}</Text>
                  <Text style={{ fontSize: 13, color: colors.muted }}>{statusOf(m, l)}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <Modal transparent visible={askPermission} animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(15,31,29,0.55)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 24, gap: 16 }}>
            <Logo />
            <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>Allow location access?</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: colors.muted }}>
              {(group?.name || name)} wants to show your live location on the group map. You can stop sharing any time.
            </Text>
            <Btn title="Allow while using app" onPress={allow} />
            <Btn secondary title="Not now" onPress={() => setAskPermission(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: '#fff', borderRadius: 16, padding: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: 360, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 12, paddingHorizontal: 24, paddingBottom: 24, elevation: 8, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16 },
});
