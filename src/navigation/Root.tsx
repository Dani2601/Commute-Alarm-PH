import React, { useEffect, useState } from 'react';
import { Welcome } from '../features/onboarding/Welcome';
import { Recovery } from '../features/trip-monitoring/Recovery';
import { clearTrip, recoverTrip } from '../location/native';
import { useText } from '../language';
import { useWindowDimensions } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  House,
  Bookmark,
  History as Clock,
  Settings as Gear,
} from 'lucide-react-native';
import { StorageGate } from '../components/StorageGate';
import { Home } from '../features/dashboard/Home';
import { Saved } from '../features/saved-places/Saved';
import { History } from '../features/trip-history/History';
import { Settings } from '../features/settings/Settings';
import { OfflineMaps } from '../features/offline-maps/OfflineMaps';
import { Search } from '../features/destinations/Search';
import { Configure } from '../features/commute-alarm/Configure';
import { Live } from '../features/trip-monitoring/Live';
import { Trip, Arrival } from '../features/trip-monitoring/Trip';
import { font, useColors } from '../theme';
import { usePreview } from '../store';
import { Routes, Tabs } from './types';

const Tab = createBottomTabNavigator<Tabs>();
const Stack = createNativeStackNavigator<Routes>();
const icons = {
  Home: House,
  'Saved Places': Bookmark,
  'Trip History': Clock,
  Settings: Gear,
};
function renderIcon(name: keyof Tabs) {
  const Icon = icons[name];
  return function TabIcon({
    color,
    focused,
  }: {
    color: string;
    focused: boolean;
  }) {
    return <Icon color={color} size={22} strokeWidth={focused ? 2.6 : 1.9} />;
  };
}
const tabIcons = {
  Home: renderIcon('Home'),
  'Saved Places': renderIcon('Saved Places'),
  'Trip History': renderIcon('Trip History'),
  Settings: renderIcon('Settings'),
};
function Main() {
  const t = useText();
  const { width } = useWindowDimensions();
  const c = useColors();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: {
          fontFamily: font.medium,
          fontSize: width < 360 ? 10 : 11,
        },
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
        tabBarIcon: tabIcons[route.name],
        tabBarLabel: t(route.name),
        tabBarAllowFontScaling: true,
      })}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Saved Places" component={Saved} />
      <Tab.Screen name="Trip History" component={History} />
      <Tab.Screen name="Settings" component={Settings} />
    </Tab.Navigator>
  );
}
export function Root() {
  return (
    <StorageGate>
      <Router />
    </StorageGate>
  );
}
function Router() {
  const language = usePreview(s => s.language);
  const [trip, setTrip] = useState<Awaited<ReturnType<typeof recoverTrip>>>();
  useEffect(() => {
    recoverTrip()
      .then(setTrip)
      .catch(() => setTrip(null));
  }, []);
  const dark = usePreview(s => s.dark);
  if (trip === undefined) return null;
  const initialState = trip
    ? { index: 1, routes: [{ name: 'Main' }, trip] }
    : undefined;
  return (
    <NavigationContainer
      initialState={initialState}
      onStateChange={state => {
        const current = state?.routes[state.index];
        if (current && !['Live', 'Arrival', 'Recovery'].includes(current.name))
          clearTrip();
      }}
      theme={dark ? DarkTheme : DefaultTheme}
    >
      {!language && !trip ? (
        <Welcome />
      ) : (
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            statusBarStyle: dark ? 'light' : 'dark',
          }}
        >
          <Stack.Screen name="Main" component={Main} />
          <Stack.Screen name="OfflineMaps" component={OfflineMaps} />
          <Stack.Screen name="Search" component={Search} />
          <Stack.Screen name="Configure" component={Configure} />
          <Stack.Screen
            name="Trip"
            component={Trip}
            options={{ statusBarStyle: 'light' }}
          />
          <Stack.Screen name="Recovery" component={Recovery} />
          <Stack.Screen name="Live" component={Live} />
          <Stack.Screen name="Arrival" component={Arrival} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
