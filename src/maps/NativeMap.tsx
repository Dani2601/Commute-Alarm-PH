import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Camera,
  Map,
  Marker,
  GeoJSONSource,
  Layer,
  type CameraRef,
  type MapRef,
  type StyleSpecification,
} from '@maplibre/maplibre-react-native';
import type { FeatureCollection, MultiLineString } from 'geojson';
import { MapPin, Plus, Minus, LocateFixed } from 'lucide-react-native';
import { useColors, blue } from '../theme';
import { usePreview, type Place } from '../store';
import { useText } from '../language';
import { readStreets } from './regions';
import type { Point } from '../location/distance';
import { bounds, circle, coordinate, connection } from './geometry';

export type MapOptions = {
  place?: Place;
  places?: Place[];
  pick?: (place: Place) => void;
  radius?: number;
  current?: Point;
};

const mapStyle = { flex: 1 };
const padding = { top: 43, bottom: 25, left: 29, right: 38 };
const overview: FeatureCollection = JSON.parse(
  require('./manila.json').geojson,
);

const Roads = memo(function RoadLayers({ dark }: { dark: boolean }) {
  const [streets, setStreets] = useState<MultiLineString>();
  useEffect(() => {
    let mounted = true;
    readStreets()
      .then(data => {
        if (mounted && data.coordinates.length) setStreets(data);
      })
      .catch(() => {
        /* Bundled roads remain available. */
      });
    return () => {
      mounted = false;
    };
  }, []);
  const road = dark ? '#425c7d' : '#ffffff';
  return (
    <>
      <GeoJSONSource id="overview" data={overview}>
        <Layer
          id="parks"
          type="fill"
          filter={['==', 'kind', 'park']}
          paint={{ 'fill-color': dark ? '#1D5148' : '#B5E0CB' }}
        />
        <Layer
          id="lakes"
          type="fill"
          filter={['==', 'kind', 'water']}
          paint={{ 'fill-color': dark ? '#124060' : '#ACD9FA' }}
        />
        <Layer
          id="rivers"
          type="line"
          filter={['==', 'kind', 'river']}
          paint={{
            'line-color': dark ? '#206595' : '#94CEF6',
            'line-width': 3,
          }}
        />
        <Layer
          id="roads"
          type="line"
          filter={['==', 'kind', 'road']}
          paint={{ 'line-color': road, 'line-width': 2 }}
        />
        <Layer
          id="avenues"
          type="line"
          filter={['==', 'kind', 'artery']}
          paint={{
            'line-color': dark ? '#7A8FA8' : '#FFFBDB',
            'line-width': 4,
          }}
        />
        <Layer
          id="rail"
          type="line"
          filter={['==', 'kind', 'rail']}
          paint={{
            'line-color': dark ? '#ADC2D8' : '#98A8C0',
            'line-width': 1.5,
            'line-dasharray': [3, 2],
          }}
        />
      </GeoJSONSource>
      {streets && (
        <GeoJSONSource id="local" data={streets}>
          <Layer
            id="streets"
            type="line"
            minzoom={12}
            paint={{ 'line-color': road, 'line-width': 1.3 }}
          />
        </GeoJSONSource>
      )}
    </>
  );
});

export function NativeMap({
  place,
  places,
  radius,
  current,
  pick,
  fail,
}: MapOptions & { fail: () => void }) {
  const t = useText();
  const dark = usePreview(s => s.dark);
  const c = useColors();
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const [ready, setReady] = useState(false);
  const style = useMemo<StyleSpecification>(
    () => ({
      version: 8,
      sources: {},
      layers: [
        {
          id: 'land',
          type: 'background',
          paint: { 'background-color': dark ? '#142E50' : '#DFE8F4' },
        },
      ],
    }),
    [dark],
  );
  const ring = useMemo(
    () => (place && radius ? circle(place, radius) : undefined),
    [place, radius],
  );
  const pins = places ?? (place ? [place] : []);
  const frame = useMemo(() => {
    const points = ring
      ? [...ring.coordinates[0]]
      : (places ?? []).map(coordinate);
    if (current) points.push(coordinate(current));
    if (points.length < 2)
      return bounds([
        [120.963, 14.51],
        [121.09, 14.68],
      ]);
    return bounds(points);
  }, [ring, places, current]);
  const fit = () =>
    camera.current?.fitBounds(frame, { padding, duration: 250 });
  useEffect(() => {
    if (ready) camera.current?.fitBounds(frame, { padding, duration: 250 });
  }, [frame, ready]);
  const zoom = async (delta: number) => {
    const level = await map.current?.getZoom();
    if (level !== undefined)
      camera.current?.zoomTo(level + delta, { duration: 180 });
  };
  return (
    <>
      <Map
        ref={map}
        androidView="texture"
        mapStyle={style}
        style={mapStyle}
        attribution={false}
        logo={false}
        compass={false}
        scaleBar={false}
        touchRotate={false}
        touchPitch={false}
        onDidFailLoadingMap={fail}
        onDidFinishLoadingStyle={() => setReady(true)}
      >
        <Camera
          ref={camera}
          initialViewState={{ bounds: frame, padding }}
          maxZoom={18}
        />
        <Roads dark={dark} />
        {ring && (
          <GeoJSONSource id="radius" data={ring}>
            <Layer
              id="range"
              type="fill"
              paint={{ 'fill-color': blue, 'fill-opacity': 0.17 }}
            />
            <Layer
              id="edge"
              type="line"
              paint={{
                'line-color': c.accent,
                'line-width': 2,
                'line-dasharray': [3, 2],
              }}
            />
          </GeoJSONSource>
        )}
        {place && current && (
          <GeoJSONSource id="distance" data={connection(current, place)}>
            <Layer
              id="sight"
              type="line"
              paint={{
                'line-color': c.accent,
                'line-width': 2.5,
                'line-dasharray': [2, 2],
              }}
            />
          </GeoJSONSource>
        )}
        {current && (
          <Marker lngLat={coordinate(current)}>
            <View
              accessible
              accessibilityLabel={t('Current location')}
              className="h-5 w-5 rounded-full bg-primary border-[3px] border-white"
            />
          </Marker>
        )}
        {pins.map(pin => (
          <Marker
            key={pin.id}
            lngLat={coordinate(pin)}
            anchor="bottom"
            onPress={pick ? () => pick(pin) : undefined}
          >
            <View
              accessible
              accessibilityLabel={pin.name}
              className="items-center justify-end w-11 h-11"
            >
              <MapPin
                fill={blue}
                color="white"
                size={pin.id === place?.id ? 40 : 29}
                strokeWidth={1.8}
              />
            </View>
          </Marker>
        ))}
      </Map>
      <View className="absolute top-2 right-2 rounded-xl bg-surface">
        {(
          [
            ['Zoom in', Plus, 1],
            ['Zoom out', Minus, -1],
            ['Recenter', LocateFixed, 0],
          ] as const
        ).map(([label, Icon, delta]) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={t(label)}
            className="h-11 w-11 items-center justify-center active:opacity-60"
            onPress={() => (delta ? zoom(delta).catch(fail) : fit())}
          >
            <Icon size={19} color={c.ink} />
          </Pressable>
        ))}
      </View>
    </>
  );
}
