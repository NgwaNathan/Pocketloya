import React, { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { ScalesMark } from '@/components/Brand';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing, radius } from '@/theme';

const { width } = Dimensions.get('window');

type Slide = { title: string; body: string; statement?: string };

export default function Onboarding() {
  const router = useRouter();
  const { t } = useTranslation();
  const slidesRaw = t('onboarding.slides', { returnObjects: true }) as { title: string; body: string }[];
  // Universal, country-agnostic value highlights — shown before we know the
  // user's country (so no country-specific "Did You Know" facts here).
  const highlights = t('onboarding.highlights', { returnObjects: true }) as string[];
  const slides: Slide[] = slidesRaw.map((s, i) => ({
    ...s,
    statement: highlights[i % highlights.length],
  }));
  const setOnboarded = useAuthStore((s) => s.setOnboarded);
  const [page, setPage] = useState(0);
  const ref = useRef<FlatList<Slide>>(null);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const p = Math.round(e.nativeEvent.contentOffset.x / width);
    if (p !== page) {
      setPage(p);
      Haptics.selectionAsync().catch(() => {});
    }
  }, [page]);

  const goNext = () => {
    if (page < slides.length - 1) {
      ref.current?.scrollToIndex({ index: page + 1, animated: true });
    } else {
      setOnboarded();
      router.replace('/(auth)/login');
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <View style={styles.topRow}>
        <ScalesMark size={36} />
        <Pressable
          onPress={() => {
            setOnboarded();
            router.replace('/(auth)/login');
          }}
          hitSlop={12}
        >
          <Text variant="label" color={theme.textMuted}>
            {t('common.skip')}
          </Text>
        </Pressable>
      </View>

      <FlatList
        ref={ref}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => `slide-${i}`}
        renderItem={({ item, index }) => (
          <SlideView slide={item} index={index} active={page === index} />
        )}
        onScroll={onScroll}
        scrollEventThrottle={16}
        bounces={false}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      />

      <View style={styles.dots}>
        {slides.map((_, i) => (
          <MotiView
            key={i}
            animate={{
              width: i === page ? 28 : 8,
              backgroundColor: i === page ? theme.accent : 'rgba(255,255,255,0.18)',
            }}
            transition={{ type: 'timing', duration: 250 }}
            style={styles.dot}
          />
        ))}
      </View>

      <View style={styles.cta}>
        <Button
          label={page < slides.length - 1 ? t('common.continue') : t('onboarding.getStarted')}
          onPress={goNext}
          haptic="medium"
        />
        <Pressable
          onPress={() => {
            setOnboarded();
            router.replace('/(auth)/login');
          }}
          style={{ marginTop: spacing.lg, alignSelf: 'center' }}
          hitSlop={12}
        >
          <Text variant="label" color={theme.textMuted}>
            {t('onboarding.iAlreadyHaveAccount')}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

function SlideView({ slide, index, active }: { slide: Slide; index: number; active: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.slide, { width }]}>
      <MotiView
        animate={{ opacity: active ? 1 : 0.4, translateY: active ? 0 : 20 }}
        transition={{ type: 'timing', duration: 500 }}
        style={styles.illustration}
      >
        <View
          style={[
            styles.illustrationFrame,
            { transform: [{ rotate: `${index * 5 - 5}deg` }] },
          ]}
        >
          <ScalesMark size={92} />
        </View>
      </MotiView>

      <Text variant="displayLarge" color={theme.text} align="center">
        {slide.title}
      </Text>
      <Text
        variant="bodyLarge"
        color={theme.textMuted}
        align="center"
        style={{ marginTop: spacing.lg, paddingHorizontal: spacing.md }}
      >
        {slide.body}
      </Text>

      {slide.statement ? (
        <View style={styles.factCard}>
          <Text variant="overline" color={theme.accent}>
            {t('onboardingExtra.highlight')}
          </Text>
          <Text
            variant="body"
            color={theme.text}
            style={{ marginTop: spacing.xs }}
          >
            {slide.statement}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  slide: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  illustration: { alignItems: 'center', marginBottom: spacing.huge },
  illustrationFrame: {
    width: 180,
    height: 180,
    borderRadius: 90,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217,180,65,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.25)',
  },
  factCard: {
    marginTop: spacing.huge,
    marginHorizontal: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(217,180,65,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.18)',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: 6,
  },
  dot: { height: 8, borderRadius: 4 },
  cta: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
});
