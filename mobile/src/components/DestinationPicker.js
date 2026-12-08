import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { Field } from './UI';
import { colors } from '../theme';
import { searchPlaces } from '../services/places';

export default function DestinationPicker({ value, onChange, label = 'Destination (optional)' }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const q = text.trim();
    if (value || q.length < 3) { setResults([]); setMessage(''); return; }
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await searchPlaces(q);
        setResults(r);
        setMessage(r.length ? '' : 'No places found');
      } catch (e) { setResults([]); setMessage(e.message); }
      setBusy(false);
    }, 600);
    return () => clearTimeout(t);
  }, [text, value]);

  if (value) {
    return (
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.ink }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: colors.accent, padding: 12, gap: 12 }}>
          <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: colors.ink }} numberOfLines={2}>{value.name}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove destination"
            onPress={() => { setText(''); onChange(null); }} style={{ padding: 6 }}>
            <Text style={{ color: colors.danger, fontWeight: '600' }}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      <Field label={label} value={text} onChangeText={setText} placeholder="e.g. Gandhinagar" autoCorrect={false} />
      {busy ? <ActivityIndicator color={colors.accent} /> : null}
      {message ? <Text style={{ fontSize: 13, color: colors.muted }}>{message}</Text> : null}
      {results.map((p, i) => (
        <TouchableOpacity key={`${p.lat},${p.lng},${i}`} accessibilityRole="button"
          onPress={() => { setResults([]); onChange({ name: p.name, lat: p.lat, lng: p.lng }); }}
          style={{ backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ fontWeight: '600', color: colors.ink }}>{p.name}</Text>
          <Text style={{ fontSize: 12, color: colors.muted, marginTop: 2 }} numberOfLines={2}>{p.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
