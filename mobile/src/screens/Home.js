import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, Title, Card, Btn } from '../components/UI';
import { colors } from '../theme';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Home({ navigation }) {
  const { user, logout } = useAuth();
  const [groups, setGroups] = useState([]);
  useFocusEffect(useCallback(() => { api.get('/groups/mine').then(setGroups).catch(() => {}); }, []));

  const Header = (
    <View style={{ gap: 20 }}>
      <Title sub="Create a group or join one with a code.">{`Hi, ${user.name}`}</Title>
      <Card style={{ gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>Create a group</Text>
        <Text style={{ fontSize: 14, color: colors.muted }}>You become the admin and get a join code.</Text>
        <Btn title="Create group" onPress={() => navigation.navigate('CreateGroup')} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.ink }}>Join a group</Text>
        <Text style={{ fontSize: 14, color: colors.muted }}>Enter the code your admin shared.</Text>
        <Btn secondary title="Join with code" onPress={() => navigation.navigate('JoinGroup')} />
      </Card>
      <Text style={{ fontWeight: '700', color: colors.ink, marginTop: 8 }}>Your groups</Text>
      {groups.length === 0 && <Text style={{ fontSize: 14, color: colors.muted }}>No groups yet.</Text>}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={groups} keyExtractor={(g) => g.id} ListHeaderComponent={Header}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListFooterComponent={<TouchableOpacity onPress={logout} style={{ padding: 16, alignItems: 'center' }}><Text style={{ color: colors.muted }}>Switch name</Text></TouchableOpacity>}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('GroupMap', { groupId: item.id, name: item.name })}>
            <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>{item.name}</Text>
                <Text style={{ fontSize: 13, color: colors.muted }}>{item.memberCount} members{item.isAdmin ? ' · Admin' : ''}</Text>
              </View>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Open</Text>
            </Card>
          </TouchableOpacity>
        )}
      />
    </Screen>
  );
}
