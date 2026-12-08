import React from 'react';
import { View, Text, Share, Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Screen, Logo, Btn, Card } from '../components/UI';
import { colors } from '../theme';

export default function ShareCode({ route, navigation }) {
  const { group } = route.params;
  return (
    <Screen style={{ gap: 16, paddingTop: 48 }}>
      <View style={{ alignItems: 'center', gap: 16 }}>
        <Logo />
        <Text style={{ fontSize: 28, fontWeight: '700', color: colors.ink, textAlign: 'center' }}>{group.name} is ready</Text>
        <Text style={{ fontSize: 16, color: colors.muted }}>Share this code so others can join.</Text>
        <Card style={{ width: '100%', padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 40, fontWeight: '700', letterSpacing: 6, color: colors.accent }}>{group.code}</Text>
        </Card>
      </View>
      <Btn title="Share code" onPress={() => Share.share({ message: `Join my group "${group.name}" on Live Location with code: ${group.code}` })} />
      <Btn secondary title="Copy code" onPress={async () => { await Clipboard.setStringAsync(group.code); Alert.alert('Copied', group.code); }} />
      <View style={{ flex: 1 }} />
      <Btn title="Open group map" onPress={() => navigation.replace('GroupMap', { groupId: group.id, name: group.name })} />
    </Screen>
  );
}
