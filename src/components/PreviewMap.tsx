import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { blue } from '../theme';
import { usePreview } from '../store';

const day = { land: '#E1E8F4', park: '#B9E3CF', road: '#FFFFFF', ring: blue };
const night = {
  land: '#142E50',
  park: '#20605F',
  road: '#38557B',
  ring: '#81ADFF',
};

// A schematic neighborhood with no location data. Circle sizes are illustrative.
export function PreviewMap({
  radius,
  remaining,
  arrival = false,
  live = false,
}: {
  radius: number;
  remaining?: number;
  arrival?: boolean;
  live?: boolean;
}) {
  const dark = usePreview(s => s.dark);
  const trip = remaining !== undefined;
  const dim = dark || (trip && !live) || arrival;
  const ring = arrival ? '#00D5FF' : (dim ? night : day).ring;
  const x = trip ? 284 : 180,
    y = trip ? 69 : arrival ? 122 : 114;
  const r = arrival
    ? 88
    : trip
    ? Math.min(58, Math.max(23, (110 * radius) / remaining))
    : 34 + Math.sqrt(radius / 500) * 35;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Illustrative map, ${radius} m alarm radius`}
      className={
        arrival
          ? '-mx-4 aspect-[1.48] overflow-hidden'
          : trip
          ? 'aspect-[1.48] rounded-panel overflow-hidden'
          : 'aspect-[1.59] rounded-panel overflow-hidden'
      }
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 244"
        preserveAspectRatio="xMidYMid slice"
      >
        <Streets dark={dim} />
        <Circle
          cx={x}
          cy={y}
          r={r}
          fill={blue}
          fillOpacity={arrival ? 0.38 : 0.2}
          stroke={ring}
          strokeWidth={2}
          strokeDasharray="5 5"
        />
        {trip && (
          <G stroke="white">
            <Path
              stroke={dim ? 'white' : blue}
              d={`M53 201 L${x} ${y}`}
              strokeWidth={2.5}
              strokeDasharray="7 6"
            />
            <Circle cx={53} cy={201} r={11} fill={blue} strokeWidth={4} />
          </G>
        )}
        {arrival && (
          <Circle
            cx={x}
            cy={y}
            r={12}
            fill={blue}
            stroke="white"
            strokeWidth={5}
          />
        )}
        <G x={arrival ? 215 : x} y={arrival ? 100 : y}>
          <Path
            d="M0 2C-4 -5 -19 -16 -19 -28A19 19 0 1 1 19 -28C19 -16 4 -5 0 2Z"
            fill={blue}
            stroke="white"
            strokeWidth={3}
          />
          <Circle cy={-28} cx={0} r={7} fill="white" />
        </G>
      </Svg>
    </View>
  );
}
export function Streets({ dark }: { dark: boolean }) {
  const colors = dark ? night : day;
  return (
    <G>
      <Rect width="360" height="244" fill={colors.land} />
      <Path
        fill={colors.park}
        d="M0 3L51 29Q63 35 56 51L40 82Q36 90 24 84L0 75Z M270 6L317 24L287 72L245 48Z M0 232L40 165L91 178L75 222L55 244H0Z M201 212L222 178L250 196L230 232Z"
      />
      <G
        stroke={colors.road}
        strokeWidth={3}
        fill="none"
        strokeLinejoin="round"
      >
        <Path d="M-8 79L58 95L105 64L164 75L259 43L383 105 M-5 18L90 50L155 31L206 54L253 -5 M55 -6L38 34L104 89L87 140L143 165L104 251 M-9 143L62 163L87 113L137 125L171 72L207 94L257 10 M96 -5L115 52L148 41L163 95 M209 -4L177 39L228 62 M343 -9L301 60L278 105L360 157 M362 35L331 93L363 111 M-3 214L40 144L5 121 M112 251L169 217L227 237L264 214L346 238 M173 251L214 178L273 208L333 183L370 195 M131 241L156 171L215 136L278 105L257 175L317 207L301 250 M323 111L302 163L373 177" />
        <Path
          strokeWidth={6}
          d="M-8 96L99 126L191 104L260 121L370 154 M-5 181L91 207L162 158L209 161L288 176L363 53 M135 -5L169 104L139 166L102 252 M82 -5L30 109L-8 169 M259 -8L191 104L164 151L248 193L339 248 M315 -8L260 85L226 129L214 162L174 252"
        />
      </G>
    </G>
  );
}
