import { Platform, ViewStyle } from 'react-native';

const ios = (height: number, opacity: number, radius: number): ViewStyle => ({
  shadowColor: '#000',
  shadowOffset: { width: 0, height },
  shadowOpacity: opacity,
  shadowRadius: radius,
});

export const shadows = {
  sm: Platform.select<ViewStyle>({
    ios: ios(2, 0.18, 6),
    android: { elevation: 2 },
    default: ios(2, 0.18, 6),
  })!,
  md: Platform.select<ViewStyle>({
    ios: ios(6, 0.22, 14),
    android: { elevation: 5 },
    default: ios(6, 0.22, 14),
  })!,
  lg: Platform.select<ViewStyle>({
    ios: ios(12, 0.28, 28),
    android: { elevation: 10 },
    default: ios(12, 0.28, 28),
  })!,
  goldGlow: Platform.select<ViewStyle>({
    ios: { shadowColor: '#D9B441', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.45, shadowRadius: 18 },
    android: { elevation: 8 },
    default: { shadowColor: '#D9B441', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.45, shadowRadius: 18 },
  })!,
};
