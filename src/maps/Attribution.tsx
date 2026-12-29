import React from 'react';
import { Linking, Text, Alert } from 'react-native';
export function Attribution() {
  return (
    <Text
      accessibilityRole="link"
      className="text-right font-poppins-medium text-[11px] text-muted underline py-1"
      onPress={() =>
        Linking.openURL('https://www.openstreetmap.org/copyright').catch(() =>
          Alert.alert(
            'OpenStreetMap',
            'ODbL 1.0 · www.openstreetmap.org/copyright',
          ),
        )
      }
    >
      © OpenStreetMap contributors · ODbL
    </Text>
  );
}
