import React from 'react';
import { View, ViewStyle, StyleSheet, StatusBar, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/theme';

interface Props {
  children: React.ReactNode;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  style?: ViewStyle;
  hero?: boolean; // gradient background variant for marketing/onboarding screens
  floatingHeader?: boolean; // skip safe-area padding so a custom header can claim it
}

export function Screen({ children, edges = ['top', 'bottom'], style, hero, floatingHeader }: Props) {
  const insets = useSafeAreaInsets();
  const padTop = floatingHeader ? 0 : edges.includes('top') ? insets.top : 0;
  const padBottom = edges.includes('bottom') ? insets.bottom : 0;

  return (
    <View style={[styles.root, style]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent={Platform.OS === 'android'}
      />
      {hero ? (
        <LinearGradient
          colors={[theme.bg, theme.bgElevated, theme.bg] as unknown as readonly [string, string, ...string[]]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      ) : null}
      <View style={{ flex: 1, paddingTop: padTop, paddingBottom: padBottom }}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
});
