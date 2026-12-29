import { useText } from '../language';
import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Path, Circle, G, Ellipse } from 'react-native-svg';
import { blue } from '../theme';

const messages = {
  saved: [
    'No saved places yet',
    'Tap the bookmark on a destination to save it here.',
  ],
  search: ['No matches found', 'Try a landmark or city, like Makati.'],
  error: ['Can’t load destinations', 'Your offline list is unavailable.'],
};
export function EmptyState({ kind }: { kind: keyof typeof messages }) {
  const t = useText();
  const [title, detail] = messages[kind];
  return (
    <View className="items-center gap-2 py-4">
      <Svg width={210} height={136} viewBox="0 0 210 136">
        <Ellipse
          cx={105}
          cy={116}
          rx={86}
          ry={9}
          fill="#B6D3FC"
          opacity={0.5}
        />
        {kind === 'error' ? (
          <G>
            <Path
              d="M30 110V40Q30 27 43 27H78L90 41H160Q174 41 174 55V110Z"
              fill="#74A8FF"
            />
            <Path
              d="M30 110L47 56H184L165 110Z"
              fill="#B4D5FF"
              stroke="white"
              strokeWidth={4}
            />
            <Path
              d="M150 61L181 115H119Z"
              stroke="white"
              strokeWidth={6}
              strokeLinejoin="round"
              fill="#FFC63E"
            />
            <Path
              d="M150 81V95M150 104V105"
              stroke="#7C4300"
              strokeLinecap="round"
              strokeWidth={5}
            />
          </G>
        ) : (
          <G>
            <Path
              d="M12 113L38 51L75 42L110 55L161 42L198 111L152 101L105 120L62 105Z"
              fill="#C4DFFF"
              stroke="white"
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <Path
              d="M24 100L34 74L56 80L48 96ZM149 91L165 61L187 101Z"
              fill="#ADE4CA"
            />
            <Path
              d="M75 43L62 105M161 44L152 100M31 68L107 96L176 74"
              stroke="white"
              strokeWidth={4}
              fill="none"
            />
            <Path
              d="M37 14L40 23L49 26L40 29L37 38L34 29L25 26L34 23Z M172 9L176 20L186 24L176 28L172 39L168 28L158 24L168 20Z"
              fill="#78A9FF"
            />
            {kind === 'saved' ? (
              <Path
                d="M82 78V19Q82 13 88 13H122Q128 13 128 19V78L105 64Z"
                fill={blue}
                stroke="white"
                strokeWidth={3}
                strokeLinejoin="round"
              />
            ) : (
              <G>
                <Circle
                  cx={96}
                  cy={49}
                  r={32}
                  fill="#E0EFFF"
                  fillOpacity={0.8}
                  stroke={blue}
                  strokeWidth={9}
                />
                <Path
                  d="M120 73L145 98"
                  stroke={blue}
                  strokeWidth={13}
                  strokeLinecap="round"
                />
              </G>
            )}
          </G>
        )}
      </Svg>
      <Text className="font-poppins-bold text-center text-[24px] text-ink">
        {t(title)}
      </Text>
      <Text className="max-w-[300px] text-center font-poppins-medium text-[15px] text-muted">
        {t(detail)}
      </Text>
    </View>
  );
}
