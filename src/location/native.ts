import {
  Linking,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import type { Routes } from '../navigation/types';
import { validPoint } from './distance';
import type { LocationEvent, Watch } from './monitor';

let session = 0;

export async function openLocationSettings(disabled: boolean) {
  if (disabled && Platform.OS === 'android') {
    await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
  } else {
    await Linking.openSettings();
  }
}

export function clearTrip() {
  NativeModules.ParaPoLocation?.clear();
}

function validAlarm(alarm: Routes['Live']['alarm']) {
  return (
    Number.isInteger(alarm?.radius) &&
    (alarm.sound === undefined ||
      ['default', 'chime', 'pulse'].includes(alarm.sound)) &&
    alarm.radius >= 50 &&
    alarm.radius <= 2000 &&
    typeof alarm.repeat === 'boolean' &&
    typeof alarm.vibration === 'boolean'
  );
}

export async function recoverTrip() {
  const snapshot = await NativeModules.ParaPoLocation?.recovery();
  if (!snapshot?.config) return null;
  try {
    const params: Routes['Live'] = JSON.parse(snapshot.config);
    if (
      !params.place?.id ||
      !validPoint(params.place) ||
      typeof params.place.name !== 'string' ||
      typeof params.place.area !== 'string' ||
      !validAlarm(params.alarm) ||
      (params.originalAlarm && !validAlarm(params.originalAlarm))
    )
      throw new Error('Invalid trip');
    if (snapshot.arrived)
      return { name: 'Arrival' as const, params: { ...params, live: true } };
    return {
      name: snapshot.running ? ('Live' as const) : ('Recovery' as const),
      params,
    };
  } catch {
    clearTrip();
    return null;
  }
}

export function locationWatch(
  requestPermission: boolean,
  config: string,
): Watch {
  return receive => {
    const native = NativeModules.ParaPoLocation;
    if (!native) {
      receive({ status: 'unavailable' });
      return () => {};
    }
    const token = Date.now() + '-' + ++session;
    let closed = false;
    const emitter = new NativeEventEmitter(
      Platform.OS === 'ios' ? native : undefined,
    );
    const sub = emitter.addListener('ParaPoFix', raw => {
      const event = raw as LocationEvent & { session: string };
      if (!closed && event.session === token) receive(event);
    });
    async function start() {
      if (Platform.OS === 'android' && requestPermission) {
        const { ACCESS_COARSE_LOCATION: coarse, ACCESS_FINE_LOCATION: fine } =
          PermissionsAndroid.PERMISSIONS;
        if (!(await PermissionsAndroid.check(fine)) && !closed) {
          await PermissionsAndroid.requestMultiple([coarse, fine]);
        }
        if (
          Number(Platform.Version) >= 33 &&
          !closed &&
          (await PermissionsAndroid.check(fine))
        ) {
          const notifications =
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
          if (!(await PermissionsAndroid.check(notifications)) && !closed)
            await PermissionsAndroid.request(notifications);
        }
      }
      // Native checks the current permission, including approximate-only access.
      if (!closed) native.start(token, config);
    }
    start().catch(() => {
      if (!closed) receive({ status: 'unavailable' });
    });
    return () => {
      closed = true;
      sub.remove();
      native.stop(token);
    };
  };
}
