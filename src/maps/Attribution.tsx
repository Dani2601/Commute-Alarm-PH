import React from 'react';
import { Linking, Text, Alert } from 'react-native';

const credits = [
  ['OpenFreeMap', 'https://openfreemap.org/'],
  ['© OpenMapTiles', 'https://openmaptiles.org/'],
  ['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'],
];

export function Attribution() {
  return (
    <Text className="text-right font-poppins-medium text-[11px] text-muted py-1">
      {credits.map(([name, url], index) => (
        <React.Fragment key={url}>
          {index > 0 && ' · '}
          <Text
            accessibilityRole="link"
            className="underline"
            onPress={() =>
              Linking.openURL(url).catch(() => Alert.alert(name, url))
            }
          >
            {name}
          </Text>
        </React.Fragment>
      ))}
    </Text>
  );
}
