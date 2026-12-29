import {
  Linking,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import type { LocationEvent, Watch } from './monitor';

let session = 0;

export async function openLocationSettings(disabled: boolean) {
  if (disabled && Platform.OS === 'android') {
    await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
  } else {
    await Linking.openSettings();
  }
}

export function locationWatch(requestPermission: boolean): Watch {
  return receive => {
    const native = NativeModules.ParaPoLocation;
    if (!native) {
      receive({ status: 'unavailable' });
      return () => {};
    }
    const token = String(++session);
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
      }
      // Native checks the current permission, including approximate-only access.
      if (!closed) native.start(token);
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
