import { NativeModules, Linking, Platform } from 'react-native';
import type { Sound } from '../commute';

export type Readiness = {
  gps: boolean;
  precise: boolean;
  notifications: boolean;
  running: boolean;
  battery: number;
};
export async function readDevice(): Promise<Readiness | undefined> {
  return NativeModules.ParaPoLocation?.readiness?.();
}
export async function deviceSettings(gpsOff: boolean) {
  if (gpsOff && Platform.OS === 'android')
    return Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
  return Linking.openSettings();
}
export function playSample(sound: Sound) {
  NativeModules.ParaPoLocation?.previewSound(sound);
}
