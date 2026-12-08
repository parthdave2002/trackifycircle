import React, { useState } from 'react';
import { View, Alert, Platform } from 'react-native';
import { Screen, Logo, Title, Field, Btn } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const say = (t, m) => (Platform.OS === 'web' ? window.alert(`${t}\n${m}`) : Alert.alert(t, m));

export default function Welcome() {
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (!name.trim()) return say('Enter your name', '');
    if (!/^\d{4,6}$/.test(pin)) return say('PIN needed', 'Choose a 4 to 6 digit PIN.');
    setBusy(true);
    try { await login(name.trim(), pin); } catch (e) { say('Could not continue', e.message); setBusy(false); }
  };

  return (
    <Screen style={{ paddingTop: 48, gap: 20 }}>
      <Logo />
      <Title sub="New here? Pick a name and a PIN. Coming back? Enter the same name and PIN.">Know where everyone is</Title>
      <Field label="Your name" value={name} onChangeText={setName} placeholder="e.g. Riya Shah" maxLength={40} />
      <Field label="PIN (4 to 6 digits)" value={pin} onChangeText={(t) => setPin(t.replace(/\D/g, ''))}
        placeholder="e.g. 4821" keyboardType="number-pad" secureTextEntry maxLength={6} />
      <View style={{ flex: 1 }} />
      <Btn title="Continue" onPress={go} loading={busy} />
    </Screen>
  );
}