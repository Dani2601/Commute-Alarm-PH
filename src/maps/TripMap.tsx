import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useText } from '../language';
import { Attribution } from './Attribution';
import type { MapOptions } from './NativeMap';

// Keep native module loading and render failures inside this optional surface.
class MapBoundary extends React.Component<
  MapOptions & { fallback: string; retry: string }
> {
  state = { failed: false };
  fail = () => this.setState({ failed: true });
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <View className="m-auto items-center px-5">
          <Text className="text-center font-poppins text-muted">
            {this.props.fallback}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => this.setState({ failed: false })}
            className="min-h-11 justify-center px-4"
          >
            <Text className="font-poppins-semi text-accent">
              {this.props.retry}
            </Text>
          </Pressable>
        </View>
      );
    return <Renderer {...this.props} fail={this.fail} />;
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
          (props.pick ? 'h-[440px]' : 'aspect-[1.59]')
        }
        accessibilityLabel={
          props.radius
            ? t('Alarm radius') + ' · ' + props.radius + ' m'
            : t('Pick on map')
        }
      >
        <MapBoundary
          {...props}
          retry={t('Try again')}
          fallback={t(
            'Map unavailable. You can still choose a stop and use GPS alerts.',
          )}
        />
      </View>
      <Attribution />
    </View>
  );
}
