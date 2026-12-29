import React from 'react';
import { Text, View } from 'react-native';
import { useText } from '../language';
import { Attribution } from './Attribution';
import type { MapOptions } from './NativeMap';

// Keep native module loading and render failures inside this optional surface.
class MapBoundary extends React.Component<MapOptions & { fallback: string }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <Text className="m-auto p-5 text-center font-poppins text-muted">
          {this.props.fallback}
        </Text>
      );
    return (
      <Renderer {...this.props} fail={() => this.setState({ failed: true })} />
    );
  }
}
function Renderer(props: MapOptions & { fail: () => void }) {
  const { NativeMap } = require('./NativeMap') as typeof import('./NativeMap');
  return <NativeMap {...props} />;
}
export function TripMap(props: MapOptions) {
  const t = useText();
  return (
    <View>
      <View
        className={
          'rounded-panel overflow-hidden bg-tint ' +
          (props.pick ? 'h-[350px]' : 'aspect-[1.59]')
        }
        accessibilityLabel={
          props.radius
            ? t('Alarm radius') + ' · ' + props.radius + ' m'
            : t('Pick on map')
        }
      >
        <MapBoundary
          {...props}
          fallback={t(
            'Map unavailable. You can still choose a stop and use GPS alerts.',
          )}
        />
      </View>
      <Attribution />
    </View>
  );
}
