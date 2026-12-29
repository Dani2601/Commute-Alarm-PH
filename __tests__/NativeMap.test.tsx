import React from 'react';
import { Provider } from 'react-redux';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { NativeMap } from '../src/maps/NativeMap';
import { places, makeStore } from '../src/store';
import { readStreets } from '../src/maps/regions';

const mockFit = jest.fn();
const mockZoom = jest.fn();
jest.mock('../src/maps/regions', () => ({ readStreets: jest.fn() }));
jest.mock('@maplibre/maplibre-react-native', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    Map: ({
      ref,
      children,
      onDidFinishLoadingStyle,
      onDidFailLoadingMap,
    }: any) => {
      ReactLib.useImperativeHandle(ref, () => ({ getZoom: async () => 13 }));
      return (
        <View
          testID="map"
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
test('renders local layers, GPS line and radius with zoom and recenter controls', async () => {
  jest.mocked(readStreets).mockResolvedValueOnce({
    type: 'MultiLineString',
    coordinates: [
      [
        [121, 14.5],
        [121, 14.6],
      ],
    ],
  });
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
  for (const id of ['overview', 'local', 'radius', 'distance'])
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
test('a failed region read still allows selection on the bundled map', async () => {
  jest.mocked(readStreets).mockRejectedValueOnce(new Error('storage'));
  const pick = jest.fn();
  await render(
    <Provider store={makeStore()}>
      <NativeMap places={places} pick={pick} fail={jest.fn()} />
    </Provider>,
  );
  const place = places[2];
  await fireEvent(
    screen.getByTestId(place.longitude + ',' + place.latitude),
    'touchEnd',
  );
  expect(pick).toHaveBeenCalledWith(place);
  expect(screen.queryByTestId('local')).toBeNull();
  expect(screen.queryByTestId('distance')).toBeNull();
});
