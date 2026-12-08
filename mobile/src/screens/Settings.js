import React, { useCallback, useState } from 'react';
import { View, Text, Switch, Share, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, Card, Btn, Avatar } from '../components/UI';
import DestinationPicker from '../components/DestinationPicker';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';
import { stopBackground } from '../services/location';
import { say, ask } from '../utils/say';
import api from '../api';

export default function Settings({ route, navigation }) {
  const { groupId } = route.params;
  const { user } = useAuth();
  const [g, setG] = useState(null);
  useFocusEffect(useCallback(() => { api.get(`/groups/${groupId}`).then(setG).catch(() => {}); }, [groupId]));
  if (!g) return <Screen />;

  const toggle = async (v) => {
    try { await api.patch(`/groups/${groupId}/settings`, { membersCanSeeAll: v }); setG({ ...g, membersCanSeeAll: v }); }
    catch (e) { say('Error', e.message); }
  };

  const saveDestination = async (d) => {
    try {
      await api.patch(`/groups/${groupId}/destination`, { destination: d });
      setG({ ...g, destination: d });
    } catch (e) { say('Could not save destination', e.message); }
  };

  const kick = async (m) => {
    if (!(await ask('Remove member', `Remove ${m.name} from the group?`, 'Remove'))) return;
    try {
      await api.del(`/groups/${groupId}/members/${m.id}`);
      setG({ ...g, members: g.members.filter((x) => x.id !== m.id) });
    } catch (e) { say('Could not remove member', e.message); }
  };

  const leave = async () => {
    const ok = await ask(
      g.isAdmin ? 'Close group?' : 'Leave group?',
      g.isAdmin ? 'As admin, leaving closes the group for everyone.' : 'You will stop sharing your location with this group.',
      g.isAdmin ? 'Close group' : 'Leave');
    if (!ok) return;
    try {
      await api.post(`/groups/${groupId}/leave`);
      stopBackground();
      navigation.navigate('Home');
    } catch (e) { say('Error', e.message); }
  };

  return (
    <Screen style={{ gap: 16 }}>
      <ScrollView contentContainerStyle={{ gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>Group settings</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Back to map" style={{ padding: 8 }}>
            <Text style={{ color: colors.accent, fontWeight: '600', fontSize: 16 }}>Back to map</Text>
          </TouchableOpacity>
        </View>

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>Members can see each other</Text>
            <Text style={{ fontSize: 13, color: colors.muted, marginTop: 4 }}>
              {g.isAdmin ? 'Turn on to share the full map with everyone.' : g.membersCanSeeAll ? 'On: everyone sees the full map.' : 'Off: only the admin sees everyone.'}
            </Text>
          </View>
          <Switch disabled={!g.isAdmin} value={g.membersCanSeeAll} onValueChange={toggle} trackColor={{ true: colors.accent, false: '#6B7C78' }} thumbColor="#fff" />
        </Card>

        <Card style={{ gap: 12 }}>
          {g.isAdmin ? (
            <DestinationPicker label="Destination" value={g.destination} onChange={saveDestination} />
          ) : (
            <>
              <Text style={{ fontWeight: '700', color: colors.ink }}>Destination</Text>
              <Text style={{ color: colors.muted }}>{g.destination ? g.destination.name : 'No destination set.'}</Text>
            </>
          )}
        </Card>

        <Card>
          <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: 8 }}>Members ({g.members.length})</Text>
          {g.members.map((m) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
              <Avatar name={m.name} id={m.id} />
              <Text style={{ flex: 1, fontWeight: '600', fontSize: 16, color: colors.ink }}>{m.name}{m.isAdmin ? ' (Admin)' : m.id === user.id ? ' (You)' : ''}</Text>
              {g.isAdmin && !m.isAdmin && (
                <TouchableOpacity onPress={() => kick(m)} accessibilityLabel={`Remove ${m.name}`} style={{ padding: 8 }}>
                  <Text style={{ color: colors.danger, fontWeight: '600' }}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </Card>

        <Btn secondary title="Share join code" onPress={() => Share.share({ message: `Join my group "${g.name}" on Live Location with code: ${g.code}` })} />
        <Btn danger title={g.isAdmin ? 'Close group' : 'Leave group'} onPress={leave} />
      </ScrollView>
    </Screen>
  );
}
