import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, pinColor } from '../theme';

export const Screen = ({ children, style }) => (
  <SafeAreaView style={[{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24 }, style]}>
    {children}
  </SafeAreaView>
);

export const Logo = () => (
  <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
      <Path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <Circle cx={12} cy={9.5} r={2.5} />
    </Svg>
  </View>
);

export const Title = ({ children, sub }) => (
  <View style={{ gap: 8 }}>
    <Text style={{ fontSize: 30, fontWeight: '700', color: colors.ink }}>{children}</Text>
    {sub ? <Text style={{ fontSize: 16, lineHeight: 24, color: colors.muted }}>{sub}</Text> : null}
  </View>
);

export const Btn = ({ title, onPress, secondary, danger, loading, disabled }) => {
  const c = danger ? colors.danger : colors.accent;
  return (
    <TouchableOpacity
      accessibilityRole="button" onPress={onPress} disabled={disabled || loading} activeOpacity={0.8}
      style={{ height: 52, borderRadius: 14, borderWidth: 2, borderColor: c, alignItems: 'center', justifyContent: 'center',
        backgroundColor: secondary || danger ? '#fff' : c, opacity: disabled ? 0.5 : 1 }}>
      {loading ? <ActivityIndicator color={secondary || danger ? c : '#fff'} /> :
        <Text style={{ fontSize: 16, fontWeight: '600', color: secondary || danger ? c : '#fff' }}>{title}</Text>}
    </TouchableOpacity>
  );
};

export const Field = ({ label, ...props }) => (
  <View style={{ gap: 8 }}>
    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.ink }}>{label}</Text>
    <TextInput placeholderTextColor="#6B7C78" {...props}
      style={{ height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 16, fontSize: 16, backgroundColor: '#fff', color: colors.ink }} />
  </View>
);

export const Card = ({ children, style }) => (
  <View style={[{ backgroundColor: '#fff', borderRadius: 18, padding: 16, shadowColor: '#0F1F1D', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 }, style]}>
    {children}
  </View>
);

export const Avatar = ({ name = '?', id, size = 40 }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: pinColor(id || name), alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.4 }}>{name.charAt(0).toUpperCase()}</Text>
  </View>
);

export const ago = (t) => {
  if (!t) return 'No location';
  const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
  if (s < 30) return 'Live now';
  if (s < 3600) return `${Math.round(s / 60) || 1} min ago`;
  return `${Math.round(s / 3600)} h ago`;
};
