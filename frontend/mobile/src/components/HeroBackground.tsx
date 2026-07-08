import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop, Rect, G } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/theme';

/**
 * Decorative hero background — soft gold radial halos over deep midnight, with
 * a subtle constellation of small gold dots. Used on onboarding, login, and
 * other "first impression" screens.
 */
export function HeroBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[theme.bg, theme.bgElevated, theme.bg] as unknown as readonly [string, string, string]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="halo1" cx="0.2" cy="0.15" r="0.6">
            <Stop offset="0" stopColor="#D9B441" stopOpacity={0.22} />
            <Stop offset="1" stopColor="#0A1929" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="halo2" cx="0.85" cy="0.85" r="0.55">
            <Stop offset="0" stopColor="#3F6594" stopOpacity={0.25} />
            <Stop offset="1" stopColor="#0A1929" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="800" fill="url(#halo1)" />
        <Rect x="0" y="0" width="400" height="800" fill="url(#halo2)" />
        <G opacity={0.5}>
          {/* a few small constellation dots */}
          {[
            [60, 120, 1.2],
            [110, 70, 0.9],
            [320, 200, 1.1],
            [350, 100, 0.8],
            [40, 480, 1.0],
            [380, 600, 0.9],
            [200, 720, 1.2],
            [280, 540, 0.8],
            [70, 360, 1.0],
          ].map(([cx, cy, r], i) => (
            <Circle key={i} cx={cx} cy={cy} r={r} fill="#D9B441" />
          ))}
        </G>
      </Svg>
    </View>
  );
}
