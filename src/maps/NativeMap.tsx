import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Camera,
  Map,
  Marker,
  GeoJSONSource,
  Layer,
  type CameraRef,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import { MapPin, Plus, Minus, LocateFixed } from 'lucide-react-native';
import { useColors, blue } from '../theme';
import { usePreview, type Place } from '../store';
import { useText } from '../language';
import type { Point } from '../location/distance';
import {
  bounds,
  circle,
  coordinate,
  connection,
  inside,
  philippines,
} from './geometry';

export type MapOptions = {
  place?: Place;
  places?: Place[];
  pick?: (place: Place) => void;
  drop?: (point: Point) => void;
  simulated?: boolean;
  radius?: number;
  position?: Point;
  current?: Point;
};

const mapStyle = { flex: 1 };
const padding = { top: 43, bottom: 25, left: 29, right: 38 };
export function NativeMap({
  place,
  places,
  radius,
  current,
  position,
  pick,
  drop,
  simulated,
  fail,
}: MapOptions & { fail: () => void }) {
  const t = useText();
  const dark = usePreview(s => s.dark);
  const c = useColors();
  const camera = useRef<CameraRef>(null);
  const map = useRef<MapRef>(null);
  const [ready, setReady] = useState(false);
  const style = dark
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/liberty';
  // Network errors can leave the native style request pending indefinitely.
  useEffect(() => {
    if (ready) return;
    const timeout = setTimeout(fail, 15000);
    return () => clearTimeout(timeout);
  }, [ready, fail]);
  const ring = useMemo(
    () => (place && radius ? circle(place, radius) : undefined),
    [place, radius],
  );
  const frame = useMemo(() => {
    if (!ring)
      return place && !drop
        ? bounds(circle(place, 300).coordinates[0])
        : philippines;
    const points = [...ring.coordinates[0]];
    if (current) points.push(coordinate(current));
    return bounds(points);
  }, [ring, current, place, drop]);
  const [view, setView] = useState<{
    bounds: typeof philippines;
    zoom: number;
  }>({
    bounds: frame,
    zoom: ring ? 13 : 3.5,
  });
  const pins =
    places
      ?.filter(
        p =>
          p.id !== place?.id &&
          (!drop || view.zoom >= 11) &&
          inside(coordinate(p), view.bounds),
      )
      .slice(0, 30) ?? [];
  if (place) pins.push(place);
  const selectedZoom = useRef(4);
  const picking = !!drop;
  useEffect(() => {
    if (ready && place && picking)
      camera.current?.easeTo({
        center: coordinate(place),
        zoom: Math.max(15, selectedZoom.current),
        duration: 300,
      });
  }, [ready, place, picking]);
  useEffect(() => {
    if (position && ready)
      camera.current?.easeTo({
        center: coordinate(position),
        zoom: 16,
        duration: 350,
      });
  }, [position, ready]);
  const fit = () =>
    camera.current?.fitBounds(frame, { padding, duration: 250 });
  useEffect(() => {
    if (ready && !picking)
      camera.current?.fitBounds(frame, { padding, duration: 250 });
  }, [frame, ready, picking]);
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
        onPress={
          drop
            ? ({ nativeEvent: { lngLat } }) => {
                if (inside(lngLat, philippines))
                  drop({ longitude: lngLat[0], latitude: lngLat[1] });
              }
            : undefined
        }
        onRegionDidChange={({ nativeEvent }) => {
          selectedZoom.current = nativeEvent.zoom;
          setView({ zoom: nativeEvent.zoom, bounds: nativeEvent.bounds });
        }}
        onDidFailLoadingMap={fail}
        onDidFinishLoadingStyle={() => setReady(true)}
      >
        <Camera
          ref={camera}
          initialViewState={{ bounds: frame, padding }}
          minZoom={3.25}
          maxBounds={philippines}
          maxZoom={18}
        />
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
        {position && (
          <Marker lngLat={coordinate(position)}>
            <View
              accessible
              accessibilityLabel={t('Current location')}
              className="h-5 w-5 rounded-full bg-primary border-[3px] border-white"
            />
          </Marker>
        )}
        {current && (
          <Marker lngLat={coordinate(current)}>
            <View
              accessible
              accessibilityLabel={t(
                simulated ? 'Simulated location' : 'Current location',
              )}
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
      <View
        className={
          picking
            ? 'absolute bottom-16 right-2 rounded-xl bg-surface'
            : 'absolute top-2 right-2 rounded-xl bg-surface'
        }
      >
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
