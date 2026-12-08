import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './src/services/location'; // registers the background task
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors } from './src/theme';
import Welcome from './src/screens/Welcome';
import Home from './src/screens/Home';
import CreateGroup from './src/screens/CreateGroup';
import ShareCode from './src/screens/ShareCode';
import JoinGroup from './src/screens/JoinGroup';
import GroupMap from './src/screens/GroupMap';
import Settings from './src/screens/Settings';
import PermissionGate from './src/components/PermissionGate';

const Stack = createNativeStackNavigator();

function Routes() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={colors.accent} /></View>;

  const navigator = (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      {!user ? (
        <Stack.Screen name="Welcome" component={Welcome} />
      ) : (
        <>
          <Stack.Screen name="Home" component={Home} />
          <Stack.Screen name="CreateGroup" component={CreateGroup} />
          <Stack.Screen name="ShareCode" component={ShareCode} />
          <Stack.Screen name="JoinGroup" component={JoinGroup} />
          <Stack.Screen name="GroupMap" component={GroupMap} />
          <Stack.Screen name="Settings" component={Settings} />
        </>
      )}
    </Stack.Navigator>
  );

  return user ? <PermissionGate>{navigator}</PermissionGate> : navigator;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer><Routes /></NavigationContainer>
        <StatusBar style="dark" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
