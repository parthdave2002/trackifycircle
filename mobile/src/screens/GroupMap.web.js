import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Avatar, ago } from '../components/UI';
import { colors, pinColor } from '../theme';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../services/socket';
import useRoute from '../hooks/useRoute';
import { ARRIVED_METERS, distanceMeters, formatDistance, formatDuration } from '../utils/geo';
import api from '../api';

const initial = (s = '?') => s.charAt(0).toUpperCase().replace(/[^A-Z0-9]/g, '?');

const pinIcon = (p) =>
  L.divIcon({
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div style="width:40px;height:40px;border-radius:50%;background:${pinColor(p.userId)};color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font:700 16px sans-serif;box-sizing:border-box">${initial(p.name)}</div>`,
  });

const flagIcon = L.divIcon({
  className: '',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  html: '<div style="width:40px;height:40px;border-radius:10px;background:#B42318;color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font:20px sans-serif;box-sizing:border-box">⚑</div>',
});

// Zooms the map to show every pin and the destination whenever fitKey changes
function FitMap({ points, dest, fitKey }) {
  const map = useMap();
  useEffect(() => {
    const pts = points.map((p) => [p.lat, p.lng]);
    if (dest) pts.push([dest.lat, dest.lng]);
    if (pts.length) map.fitBounds(pts, { padding: [60, 60], maxZoom: 16 });
  }, [fitKey]);
  return null;
}

// Flies to one member when you tap them in the list
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16);
  }, [target]);
  return null;
}

export default function GroupMap({ route: navRoute, navigation }) {
  const { groupId, name } = navRoute.params;
  const { user, token } = useAuth();
  const [group, setGroup] = useState(null);
  const [locs, setLocs] = useState({});
  const [sharing, setSharing] = useState(false);
  const [fitKey, setFitKey] = useState(0);
  const [focus, setFocus] = useState(null);
  const [, tick] = useState(0);
  const watcher = useRef(null);
  const socketRef = useRef(null);

  // Load the map stylesheet once
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  const load = useCallback(async () => {
    try {
      const g = await api.get(`/groups/${groupId}`);
      setGroup(g);
      setLocs((previous) => {
        const next = {};
        g.locations.forEach((location) => { next[location.userId] = location; });
        if (previous[user.id]) next[user.id] = previous[user.id];
        return next;
      });
    } catch (error) {
      window.alert(`Unable to load group: ${error.message}`);
      navigation.goBack();
    }
  }, [groupId, navigation, user.id]);

  const startSharing = () => {
    if (!navigator.geolocation) {
      window.alert('Location sharing is not supported by this browser.');
      return;
    }
    if (watcher.current !== null) navigator.geolocation.clearWatch(watcher.current);
    watcher.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const location = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
        socketRef.current?.emit('location:update', location);
        setLocs((previous) => ({
          ...previous,
          [user.id]: { userId: user.id, name: user.name, ...location, updatedAt: Date.now() },
        }));
        setSharing(true);
      },
      (error) => {
        setSharing(false);
        window.alert(`Unable to access your location: ${error.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  };

  // Stop tracking when leaving the page
  useEffect(() => () => {
    if (watcher.current !== null) navigator.geolocation?.clearWatch(watcher.current);
  }, []);

  // Start sharing as soon as the page opens
  useEffect(() => { startSharing(); }, []);

  useEffect(() => {
    load();
    const socket = getSocket(token);
    socketRef.current = socket;
    const isThisGroup = (event) => event.groupId === groupId;
    const onLocation = (event) => {
      if (isThisGroup(event)) setLocs((previous) => ({ ...previous, [event.userId]: event }));
    };
    const onRefresh = (event) => { if (isThisGroup(event)) load(); };
    const onRemoved = (event) => {
      if (!isThisGroup(event)) return;
      if (event.userId === user.id) {
        window.alert('You are no longer in this group.');
        navigation.navigate('Home');
      } else {
        load();
        setLocs((previous) => {
          const next = { ...previous };
          delete next[event.userId];
          return next;
        });
      }
    };
    const onDeleted = (event) => {
      if (!isThisGroup(event)) return;
      window.alert('The admin closed this group.');
      navigation.navigate('Home');
    };
    socket.on('location:update', onLocation);
    socket.on('group:settings', onRefresh);
    socket.on('group:destination', onRefresh);
    socket.on('member:joined', onRefresh);
    socket.on('member:removed', onRemoved);
    socket.on('group:deleted', onDeleted);
    socket.on('connect', load);
    const timer = setInterval(() => tick((value) => value + 1), 30000);
    return () => {
      socket.off('location:update', onLocation);
      socket.off('group:settings', onRefresh);
      socket.off('group:destination', onRefresh);
      socket.off('member:joined', onRefresh);
      socket.off('member:removed', onRemoved);
      socket.off('group:deleted', onDeleted);
      socket.off('connect', load);
      clearInterval(timer);
    };
  }, [groupId, load, navigation, token, user.id]);

  const canSeeAll = group && (group.isAdmin || group.membersCanSeeAll);
  const points = Object.values(locs);
  const dest = group?.destination || null;
  const me = locs[user.id];
  const route = useRoute(me, dest);

  // Re-fit the map when someone appears/disappears or the destination changes
  useEffect(() => {
    if (points.length || dest) setFitKey((k) => k + 1);
  }, [points.length, dest?.lat, dest?.lng]);

  const destInfo = !dest ? ''
    : !me ? 'Share your location to see the route'
    : distanceMeters(me, dest) < ARRIVED_METERS ? 'You have arrived'
    : route ? `${formatDistance(route.distance)} · ${formatDuration(route.duration)}`
    : `${formatDistance(distanceMeters(me, dest))} away (straight line)`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: 28, color: colors.ink }}>‹</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>{group?.name || name}</Text>
          {group ? <Text style={{ fontSize: 13, color: colors.muted }}>Code {group.code}</Text> : null}
        </View>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('Settings', { groupId })}>
          <Text style={{ color: colors.accent, fontWeight: '600' }}>Settings</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: colors.card, borderRadius: 18, padding: 20, marginBottom: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>Location sharing</Text>
          <Text style={{ color: colors.muted, lineHeight: 22, marginTop: 8 }}>
            See everyone's live location on the map below.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={startSharing}
            style={{ marginTop: 16, backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>
              {sharing ? 'Location sharing is on' : 'Share my location'}
            </Text>
          </TouchableOpacity>
          {group && !canSeeAll ? (
            <Text style={{ color: colors.muted, marginTop: 12 }}>
              The admin has chosen to keep other members' locations private.
            </Text>
          ) : null}
        </View>

        <View style={{ height: 380, borderRadius: 18, overflow: 'hidden', marginBottom: 20 }}>
          <MapContainer center={[22.3, 73.2]} zoom={5} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitMap points={points} dest={dest} fitKey={fitKey} />
            <FlyTo target={focus} />

            {dest && me && (route?.coordinates?.length
              ? <Polyline positions={route.coordinates} pathOptions={{ color: colors.accent, weight: 5 }} />
              : <Polyline positions={[[me.lat, me.lng], [dest.lat, dest.lng]]} pathOptions={{ color: colors.accent, weight: 3, dashArray: '8 10' }} />)}

            {points.map((p) => (
              <Marker key={p.userId} position={[p.lat, p.lng]} icon={pinIcon(p)}>
                <Popup>{p.name}: {ago(p.updatedAt)}</Popup>
              </Marker>
            ))}

            {dest && (
              <Marker position={[dest.lat, dest.lng]} icon={flagIcon}>
                <Popup>Destination: {dest.name}</Popup>
              </Marker>
            )}
          </MapContainer>
        </View>

        {dest && (
          <View style={{ backgroundColor: colors.card, borderRadius: 18, padding: 16, marginBottom: 20 }}>
            <Text style={{ fontSize: 13, color: colors.muted }}>Destination</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>{dest.name}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{destInfo}</Text>
          </View>
        )}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>
            {points.length} members with locations
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => setFitKey((k) => k + 1)}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Fit all</Text>
          </TouchableOpacity>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 16, marginBottom: 24 }}>
          {(group?.members || []).map((member) => {
            const location = locs[member.id];
            const hidden = member.id !== user.id && !canSeeAll;
            const coords = location && !hidden
              ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
              : null;
            const toGo = dest && location && !hidden && member.id !== user.id
              ? ` · ${formatDistance(distanceMeters(location, dest))} to go`
              : '';
            return (
              <TouchableOpacity
                key={member.id}
                accessibilityRole="button"
                onPress={() => location && !hidden && setFocus({ lat: location.lat, lng: location.lng })}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderBottomWidth: 1, borderBottomColor: colors.bg }}
              >
                <Avatar name={member.name} id={member.id} />
                <View style={{ flex: 1, paddingVertical: 10 }}>
                  <Text style={{ fontWeight: '600', fontSize: 16, color: colors.ink }}>
                    {member.name}{member.id === user.id ? ' (You)' : ''}{member.isAdmin ? ' · Admin' : ''}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.muted, marginTop: 3 }}>
                    {hidden ? 'Hidden' : `${ago(location?.updatedAt)}${coords ? ` · ${coords}` : ''}${toGo}`}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
