import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Screen, Title, Btn } from '../components/UI';
import { colors } from '../theme';
import api from '../api';

export default function JoinGroup({ navigation }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  const join = async () => {
    setBusy(true);
    try {
      const g = await api.post('/groups/join', { code });
      navigation.replace('GroupMap', { groupId: g.id, name: g.name });
    } catch (e) { Alert.alert('Could not join', e.message); setBusy(false); }
  };
  return (
    <Screen style={{ gap: 20, paddingTop: 48 }}>
      <Title sub="Enter the 6-character code from your admin.">Join a group</Title>
      <TouchableOpacity activeOpacity={1} onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', gap: 8 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ flex: 1, height: 60, borderRadius: 12, borderWidth: 1.5, backgroundColor: '#fff',
            borderColor: code.length === i ? colors.accent : colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.ink }}>{code[i] || ''}</Text>
          </View>
        ))}
      </TouchableOpacity>
      <TextInput ref={ref} autoFocus value={code} maxLength={6} autoCapitalize="characters" autoCorrect={false}
        onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }} />
      <View style={{ flex: 1 }} />
      <Btn title="Join group" onPress={join} loading={busy} disabled={code.length < 6} />
    </Screen>
  );
}
