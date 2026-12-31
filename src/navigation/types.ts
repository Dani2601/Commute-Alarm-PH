import { NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alarm, Place } from '../store';
export type Tabs = {
  Home: undefined;
  'Saved Places': undefined;
  'Trip History': undefined;
  Settings: undefined;
};
export type Routes = {
  Main: NavigatorScreenParams<Tabs> | undefined;
  Search: undefined;
  EditPlace: { place: Place; slot?: import('../commute').Shortcut };
  Configure: { place: Place; alarm?: Alarm };
  Recovery: { place: Place; alarm: Alarm; originalAlarm?: Alarm };
  Live: { place: Place; alarm: Alarm; originalAlarm?: Alarm };
  Trip: {
    place: Place;
    alarm: Alarm;
    originalAlarm?: Alarm;
    remaining?: number;
  };
  Arrival: {
    live?: boolean;
    diagnostics?: import('../location/diagnostics').Metrics;
    place: Place;
    alarm: Alarm;
    originalAlarm?: Alarm;
  };
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
