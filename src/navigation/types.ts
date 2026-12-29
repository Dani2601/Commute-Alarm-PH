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
  Configure: Place;
  Trip: { place: Place; alarm: Alarm; remaining?: number };
  Arrival: { place: Place; alarm: Alarm };
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
