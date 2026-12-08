import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, Text, View } from 'react-native';
import { Btn, Logo } from './UI';
import { colors } from '../theme';
import api from '../api';
import { registerForPush } from '../services/notifications';
import {
  askLocation, askNotifications, getLocationStatus, getNotificationStatus, openAppSettings,
} from '../services/permissions';

const Row = ({ title, tag, required, text, children }) => (
  <View style={{ borderWidth: 1.5, borderColor: colors.border, borderRadius: 16, padding: 16, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink, flex: 1 }}>{title}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', color: required ? colors.danger : colors.muted }}>{tag}</Text>
    </View>
    <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted }}>{text}</Text>
    {children}
  </View>
);

const Allowed = () => <Text style={{ color: colors.accent, fontWeight: '700' }}>✓ Allowed</Text>;

export default function PermissionGate({ children }) {
  const [loc, setLoc] = useState({ granted: false, canAskAgain: true });
  const [notif, setNotif] = useState('undetermined');
  const [checked, setChecked] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const registered = useRef(false);

  const refresh = useCallback(async () => {
    setLoc(await getLocationStatus());
    setNotif(await getNotificationStatus());
    setChecked(true);
  }, []);

  // Check on open, and again when the user comes back from phone settings
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  // Once notifications are allowed, register this device for Firebase push
  useEffect(() => {
    if (notif === 'granted' && !registered.current) {
      registered.current = true;
      registerForPush(api);
    }
  }, [notif]);

  const allowLocation = async () => setLoc(await askLocation());
  const allowNotifications = async () => setNotif(await askNotifications());

  // Show until location is allowed. Also show once if notifications are still undecided.
  const visible = checked && (!loc.granted || (notif === 'undetermined' && !skipped));
  const blocked = !loc.granted && !loc.canAskAgain;

  return (
    <>
      {children}
      <Modal transparent visible={visible} animationType="fade" onRequestClose={() => {}}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,31,29,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 24, gap: 14, width: '100%', maxWidth: 440 }}>
            <Logo />
            <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>Allow permissions</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: colors.muted }}>
              Live Location needs your location to work. Notifications are optional.
            </Text>

            <Row title="Location" tag="REQUIRED" required
              text="Lets your group see where you are on the map.">
              {loc.granted ? <Allowed /> : blocked ? (
                <>
                  <Text style={{ fontSize: 14, color: colors.danger }}>
                    {Platform.OS === 'web'
                      ? 'Location is blocked. Click the lock icon in the address bar, set Location to Allow, then press Check again.'
                      : 'Location is blocked. Open settings, allow Location for this app, then come back.'}
                  </Text>
                  {Platform.OS !== 'web' && <Btn title="Open settings" onPress={openAppSettings} />}
                  <Btn secondary title="Check again" onPress={refresh} />
                </>
              ) : <Btn title="Allow location" onPress={allowLocation} />}
            </Row>

            <Row title="Notifications" tag="OPTIONAL"
              text="Get alerted when someone joins your group or you are removed.">
              {notif === 'granted' ? <Allowed />
                : notif === 'denied' ? <Text style={{ fontSize: 14, color: colors.muted }}>Blocked. You can turn this on later in settings.</Text>
                : notif === 'unsupported' ? <Text style={{ fontSize: 14, color: colors.muted }}>Not supported on this device or browser.</Text>
                : <Btn secondary title="Allow notifications" onPress={allowNotifications} />}
            </Row>

            <Btn title="Continue" onPress={() => setSkipped(true)} disabled={!loc.granted} />
          </View>
        </View>
      </Modal>
    </>
  );
}