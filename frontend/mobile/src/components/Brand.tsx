import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
  Circle,
  Rect,
  Ellipse,
  G,
} from 'react-native-svg';
import { Text } from './Text';
import { theme } from '@/theme';

interface Props {
  size?: number;
  showWordmark?: boolean;
  tagline?: boolean;
  variant?: 'gold' | 'mono';
}

/**
 * Custom brand mark: classical scales of justice, redrawn as a single confident
 * geometric form. Two pans, a vertical column, a topped finial — the silhouette
 * of authority, not literal photo realism.
 */
export function ScalesMark({ size = 56, variant = 'gold' }: { size?: number; variant?: 'gold' | 'mono' }) {
  const fill = variant === 'gold' ? 'url(#scalesGrad)' : theme.accent;
  const rim = variant === 'gold' ? 'url(#scalesRim)' : theme.accent;
  const chain = variant === 'gold' ? '#D9B441' : theme.accent;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <SvgLinearGradient id="scalesGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FBE7B8" />
          <Stop offset="0.38" stopColor="#E7C45A" />
          <Stop offset="0.72" stopColor="#D9B441" />
          <Stop offset="1" stopColor="#9C7E26" />
        </SvgLinearGradient>
        <SvgLinearGradient id="scalesRim" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FCEEC4" />
          <Stop offset="1" stopColor="#CDA63C" />
        </SvgLinearGradient>
      </Defs>

      {/* hanging chains */}
      <G stroke={chain} strokeWidth={1.8} strokeLinecap="round" fill="none">
        <Path d="M28 37 L16 50" />
        <Path d="M28 37 L40 50" />
        <Path d="M92 37 L80 50" />
        <Path d="M92 37 L104 50" />
      </G>

      {/* faceted finial */}
      <Path d="M60 7 L68 16 L60 25 L52 16 Z" fill={fill} />
      {/* centre column */}
      <Rect x={56.5} y={16} width={7} height={74} rx={3.5} fill={fill} />
      {/* crossbeam */}
      <Rect x={17} y={29} width={86} height={7.5} rx={3.75} fill={fill} />
      {/* beam centre knob */}
      <Circle cx={60} cy={32.7} r={6} fill={fill} />
      {/* pan bowls */}
      <Path d="M15 51.5 Q28 70 41 51.5 Z" fill={fill} />
      <Path d="M79 51.5 Q92 70 105 51.5 Z" fill={fill} />
      {/* stepped pedestal base */}
      <Path d="M48 83 L72 83 L78 93 L42 93 Z" fill={fill} />
      <Rect x={37} y={92} width={46} height={7.5} rx={3.75} fill={fill} />
      {/* lighter pan rims for depth */}
      <Ellipse cx={28} cy={51.5} rx={13.6} ry={3.4} fill={rim} />
      <Ellipse cx={92} cy={51.5} rx={13.6} ry={3.4} fill={rim} />
    </Svg>
  );
}

export function Brand({ size = 56, showWordmark, tagline, variant = 'gold' }: Props) {
  return (
    <View style={styles.row}>
      <ScalesMark size={size} variant={variant} />
      {showWordmark ? (
        <View style={{ marginLeft: 12 }}>
          <Text variant="displayLarge" color={theme.text}>
            PocketLoya
          </Text>
          {tagline ? (
            <Text variant="bodySmall" color={theme.accentSoft} style={{ letterSpacing: 1, marginTop: 2 }}>
              JUSTICE · IN · YOUR · POCKET
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
