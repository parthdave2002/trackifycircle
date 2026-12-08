import React, { useState } from 'react';
import { View, Text, Switch, ScrollView } from 'react-native';
import { Screen, Title, Field, Btn, Card } from '../components/UI';
import DestinationPicker from '../components/DestinationPicker';
import { colors } from '../theme';
import { say } from '../utils/say';
import api from '../api';

export default function CreateGroup({ navigation }) {
  const [name, setName] = useState('');
  const [dest, setDest] = useState(null);
  const [seeAll, setSeeAll] = useState(false);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    if (!name.trim()) return say('Enter a group name');
    setBusy(true);
    try {
      const g = await api.post('/groups', { name: name.trim(), membersCanSeeAll: seeAll, destination: dest });
      navigation.replace('ShareCode', { group: g });
    } catch (e) { say('Error', e.message); setBusy(false); }
  };

  return (
    <Screen style={{ gap: 20, paddingTop: 48 }}>
      <ScrollView contentContainerStyle={{ gap: 20, paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
        <Title sub="Name it, optionally set where you are heading, and choose who can see the map.">Create group</Title>
        <Field label="Group name" value={name} onChangeText={setName} placeholder="Goa Trip 2026" maxLength={60} />
        <DestinationPicker value={dest} onChange={setDest} />
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>Members can see each other</Text>
            <Text style={{ fontSize: 13, color: colors.muted, marginTop: 4 }}>Off: only you (admin) see everyone.</Text>
          </View>
          <Switch value={seeAll} onValueChange={setSeeAll} trackColor={{ true: colors.accent, false: '#6B7C78' }} thumbColor="#fff" />
        </Card>
      </ScrollView>
      <Btn title="Create group" onPress={create} loading={busy} />
    </Screen>
  );
}
