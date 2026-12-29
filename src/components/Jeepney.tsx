import React from 'react';
import Svg, { G, Path, Rect, Circle, Ellipse } from 'react-native-svg';

// Decorative street scene. The dashboard does not use a map provider.
export function Jeepney() {
  const ink = '#112e61',
    blue = '#125DFA',
    gold = '#FFBC37';
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 360 170"
      preserveAspectRatio="xMaxYMax meet"
      accessible={false}
    >
      <Circle cx="293" cy="66" r="37" fill="#FFD365" />
      <Path
        fill="white"
        d="M196 45q2-9 14-9a15 15 0 0 1 29 1q11-1 13 8Z M302 28q2-7 9-7a10 10 0 0 1 19 0q8-1 11 7Z"
      />
      <Path
        d="M0 135v-19h16v-12h20v19h20v-9h29v-13h17v19h16V92h23v13h19V85h12V67h20v31h16V79h32v48h64V88h18V58h20v29h17v66H0Z"
        fill="#BED7FF"
      />
      <Path
        fill="#91B8FA"
        d="M0 142q9-26 30-14 16-21 36 3 18-8 27 3 24-16 41 4h158q18-29 35-14 25-22 33-8v32H0Z"
      />
      <Path d="M0 144H360V170H0Z" fill="#AECDFB" />
      <Path stroke="#fff" strokeWidth="3" d="M13 157h30m18 0h49m191 0h38" />
      <Ellipse cx="230" cy="149" rx="109" ry="6" fill="#7BA6EB" />
      <G
        stroke={ink}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path d="M163 80l5-18h132l10 9v34l12 29-170 3z" fill={blue} />
        <Path d="M162 69q3-11 17-11h116q11 0 16 12z" fill="#F8FCFF" />
        <Path
          d="M172 75h43v25h-53zM221 75h17v25h-17z M244 75h17v25h-17z M267 75h17v25h-17z M290 75h14v25h-14z"
          fill="#BEEBFF"
        />
        <Path
          d="M192 76l-17 23m24-23l-17 23m66-1 10-18m13 18 10-18"
          stroke="white"
          strokeWidth="3"
        />
        <Path d="M221 106h90l2 9h-92z" fill={gold} />
        <Path d="M232 120h39m-39 5h31" stroke="white" />
        <Path d="M125 134v-16q0-10 13-11l26-7h48l15 13v22z" fill={blue} />
        <Path d="M130 111l31-6h37l12 6z" fill="#70B4FF" stroke="none" />
        <Rect x="129" y="114" width="56" height="21" rx="4" fill="#EDF5FF" />
        <Path d="M136 119h42m-42 5h42m-42 5h42" />
        <Circle cx="196" cy="123" r="7" fill={gold} />
        <Path d="M118 134h205v7H118z" fill="#F5FBFF" />
        {[155, 212, 289].map(x => (
          <G key={x}>
            <Circle cx={x} cy="138" r="14" fill={ink} />
            <Circle cx={x} cy="138" r="7" fill="#E3EEFF" />
            <Circle cx={x} cy="138" r="2" fill={blue} />
          </G>
        ))}
        <Path
          d="M193 136a19 19 0 0 1 38 0m39 0a19 19 0 0 1 38 0"
          stroke={gold}
          strokeWidth="4"
        />
        <Path d="M217 94h-8V83" fill="none" />
        <Rect x="205" y="81" width="8" height="11" rx="2" fill="white" />
        <Path d="M108 119H81m27 10H95" stroke="#669DEA" />
      </G>
    </Svg>
  );
}
