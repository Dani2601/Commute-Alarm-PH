import React from 'react';
import { Provider } from 'react-redux';
import { act, render, screen, fireEvent } from '@testing-library/react-native';
import { NativeMap } from '../src/maps/NativeMap';
import { places, makeStore } from '../src/store';
const mockFit = jest.fn();
const mockZoom = jest.fn();
jest.mock('@maplibre/maplibre-react-native', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Map: ({
      ref,
      children,
      mapStyle,
      onRegionDidChange,
      onDidFinishLoadingStyle,
      onDidFailLoadingMap,
      onPress,
    }: any) => {
      ReactLib.useImperativeHandle(ref, () => ({ getZoom: async () => 13 }));
      return (
        <View
          testID="map"
          accessibilityLabel={mapStyle}
          onTouchMove={onRegionDidChange}
          onTouchEnd={onPress}
          onLayout={onDidFinishLoadingStyle}
          onTouchCancel={onDidFailLoadingMap}
        >
          {children}
        </View>
      );
    },
    Camera: ({ ref }: any) => {
      ReactLib.useImperativeHandle(ref, () => ({
        fitBounds: mockFit,
        zoomTo: mockZoom,
      }));
      return null;
    },
    Marker: ({ children, onPress, lngLat }: any) => (
      <View testID={lngLat.join(',')} onTouchEnd={onPress}>
        {children}
      </View>
    ),
    GeoJSONSource: ({ children, id }: any) => (
      <View testID={id}>{children}</View>
    ),
    Layer: () => null,
  };
});
test('renders online tiles, GPS line and radius with zoom and recenter controls', async () => {
  const fail = jest.fn();
  await render(
    <Provider store={makeStore()}>
      <NativeMap
        place={places[1]}
        current={places[0]}
        radius={500}
        fail={fail}
      />
    </Provider>,
  );
  expect(screen.getByTestId('map')).toHaveProp(
    'accessibilityLabel',
    'https://tiles.openfreemap.org/styles/liberty',
  );
  for (const id of ['radius', 'distance'])
    expect(screen.getByTestId(id)).toBeVisible();
  await fireEvent(screen.getByTestId('map'), 'layout');
  expect(mockFit).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('Zoom in'));
  expect(mockZoom).toHaveBeenCalledWith(14, expect.anything());
  await fireEvent.press(screen.getByLabelText('Recenter'));
  expect(mockFit).toHaveBeenCalledTimes(2);
  await fireEvent(screen.getByTestId('map'), 'touchCancel');
  expect(fail).toHaveBeenCalled();
});
test('online map allows selecting a catalog pin', async () => {
  const pick = jest.fn();
  await render(
    <Provider store={makeStore()}>
      <NativeMap
        place={places[2]}
        places={places}
        pick={pick}
        fail={jest.fn()}
      />
    </Provider>,
  );
  await fireEvent(screen.getByTestId('map'), 'touchMove', {
    nativeEvent: { bounds: [121.01, 14.62, 121.09, 14.68], zoom: 13 },
  });
  const place = places[2];
  await fireEvent(
    screen.getByTestId(place.longitude + ',' + place.latitude),
    'touchEnd',
  );
  expect(pick).toHaveBeenCalledWith(place);
  expect(screen.queryByTestId('local')).toBeNull();
  expect(screen.queryByTestId('distance')).toBeNull();
});

test('country picker opens without reading detail and drops only within the browsing extent', async () => {
  const drop = jest.fn();
  await render(
    <Provider store={makeStore()}>
      <NativeMap
        drop={drop}
        pick={jest.fn()}
        places={places}
        fail={jest.fn()}
      />
    </Provider>,
  );
  expect(screen.queryByTestId('local')).toBeNull();
  for (const lngLat of [
    [0, 0],
    [123.9, 10.3],
  ]) {
    await fireEvent(screen.getByTestId('map'), 'touchEnd', {
      nativeEvent: { lngLat },
    });
  }
  expect(drop).toHaveBeenCalledTimes(1);
  expect(drop).toHaveBeenCalledWith({ longitude: 123.9, latitude: 10.3 });
});

test('a stalled online style triggers the map fallback', async () => {
  jest.useFakeTimers();
  try {
    const fail = jest.fn();
    await render(
      <Provider store={makeStore()}>
        <NativeMap fail={fail} />
      </Provider>,
    );
    await act(async () => {
      jest.advanceTimersByTime(15000);
    });
    expect(fail).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});
