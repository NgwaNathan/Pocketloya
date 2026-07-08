import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { HeroBackground } from '@/components/HeroBackground';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { useAuthStore } from '@/stores/authStore';
import {
  fetchLexPackages,
  fetchPaymentMethods,
  initiateTopUp,
  type BackendPackage,
  type BackendPaymentMethod,
} from '@/services/billingService';
import { fetchIapProducts, purchaseLexPack } from '@/services/iap';
import { ApiError } from '@/services/api';
import { theme, spacing, radius } from '@/theme';

const IS_IOS = Platform.OS === 'ios';

const CURRENCY_SYMBOLS: Record<string, string> = { XAF: 'F', XOF: 'F' };

function formatPrice(price: number, currency: string): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const value = Math.round(price).toLocaleString();
  return symbol ? `${value} ${symbol}` : `${value} ${currency}`;
}

function lexAmount(decimalString: string): number {
  return Math.round(Number(decimalString) || 0);
}

export default function Store() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [packages, setPackages] = useState<BackendPackage[]>([]);
  const [methods, setMethods] = useState<BackendPaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPack, setSelectedPack] = useState<number | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  // iOS only: App Store localized price per apple_product_id (Apple sets the price).
  const [iapPrices, setIapPrices] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // On iOS we sell only via Apple IAP — no mobile-money methods.
      const [pkgs, pms] = await Promise.all([
        fetchLexPackages(),
        IS_IOS ? Promise.resolve([] as BackendPaymentMethod[]) : fetchPaymentMethods(),
      ]);
      setPackages(pkgs);
      setMethods(pms);
      const defaultPack = pkgs.find((p) => p.is_default) ?? pkgs[0];
      if (defaultPack) setSelectedPack(defaultPack.id);
      if (pms[0]) setSelectedMethod(pms[0].id);

      if (IS_IOS) {
        const skus = pkgs.map((p) => p.apple_product_id).filter(Boolean);
        try {
          const products = await fetchIapProducts(skus);
          const map: Record<string, string> = {};
          for (const prod of products) {
            map[prod.id] = prod.displayPrice ?? '';
          }
          setIapPrices(map);
          if (skus.length > 0 && products.length === 0) {
            console.warn('[iap] No App Store products returned for packs', skus);
          }
        } catch (e) {
          // Non-fatal for display (we fall back to backend prices), but log it —
          // empty/failed product loads are why a purchase later fails "SKU not found".
          console.warn('[iap] fetchIapProducts failed', e);
        }
      }
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : t('store.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
    refreshProfile();
  }, [load, refreshProfile]);

  const pack = useMemo(
    () => packages.find((p) => p.id === selectedPack) ?? null,
    [packages, selectedPack],
  );
  const method = useMemo(
    () => methods.find((m) => m.id === selectedMethod) ?? null,
    [methods, selectedMethod],
  );

  // iOS: purchase through Apple IAP, then the backend verifies + credits instantly.
  const onBuyIOS = async () => {
    if (!pack || !user) return;
    if (!pack.apple_product_id) {
      Alert.alert(t('store.failTitle'), t('store.failBody'));
      return;
    }
    setPaying(true);
    try {
      await purchaseLexPack(pack.apple_product_id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await refreshProfile();
      router.back();
    } catch (e: any) {
      // User-cancelled purchases are not errors worth alerting on.
      const code = e?.code ?? '';
      if (code === 'E_USER_CANCELLED' || code === 'E_USER_CANCELED') return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const msg =
        code === 'E_IAP_PRODUCT_UNAVAILABLE'
          ? t('store.unavailable')
          : e instanceof ApiError
            ? e.message
            : e?.message ?? t('store.failBody');
      Alert.alert(t('store.failTitle'), msg);
    } finally {
      setPaying(false);
    }
  };

  // Android / web: mobile money — charge is approved on the user's phone.
  const onBuyMoMo = async () => {
    if (!pack || !method || !user) return;
    setPaying(true);
    try {
      await initiateTopUp({
        package_id: pack.id,
        provider: method.provider,
        phone_number: user.phone,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert(t('store.pendingTitle'), t('store.pendingBody', { provider: method.name }));
      // Balance updates once the mobile-money charge is approved + webhook lands.
      setTimeout(() => refreshProfile(), 4000);
      router.back();
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(t('store.failTitle'), e instanceof ApiError ? e.message : t('store.failBody'));
    } finally {
      setPaying(false);
    }
  };

  const onBuy = IS_IOS ? onBuyIOS : onBuyMoMo;

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack title={t('store.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        <Text variant="body" color={theme.textMuted}>
          {t('store.subtitle')}
        </Text>

        {/* Current Lex balance */}
        <Card variant="gold" padding={spacing.lg} style={{ marginTop: spacing.lg }}>
          <View style={styles.balanceRow}>
            <Ionicons name="diamond" size={20} color={theme.accent} />
            <View style={{ marginLeft: spacing.md }}>
              <Text variant="overline" color={theme.accent}>
                {t('store.yourBalance')}
              </Text>
              <Text variant="displayLarge" color={theme.text}>
                {user?.credits ?? 0} {t('store.lex')}
              </Text>
            </View>
          </View>
        </Card>

        {loading ? (
          <ActivityIndicator color={theme.accent} style={{ marginTop: spacing.huge }} />
        ) : loadError ? (
          <View style={{ marginTop: spacing.huge, alignItems: 'center' }}>
            <Text variant="body" color={theme.textMuted} align="center">
              {loadError}
            </Text>
            <Button label={t('common.retry')} onPress={load} variant="ghost" style={{ marginTop: spacing.md }} />
          </View>
        ) : (
          <>
            <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
              {packages.map((p, idx) => {
                const active = selectedPack === p.id;
                const bonus = lexAmount(p.lex_reward);
                return (
                  <MotiView
                    key={p.id}
                    from={{ opacity: 0, translateY: 8 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: 'timing', duration: 300, delay: idx * 60 }}
                  >
                    <Pressable onPress={() => setSelectedPack(p.id)}>
                      <Card variant={p.tag === 'best_value' ? 'gold' : 'glass'} padding={spacing.lg}>
                        <View style={styles.packRow}>
                          <View style={[styles.radio, active && styles.radioActive]}>
                            {active ? <View style={styles.radioInner} /> : null}
                          </View>
                          <View style={{ flex: 1, marginLeft: spacing.md }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                              <Text variant="h3" color={theme.text}>
                                {p.name}
                              </Text>
                              {p.tag === 'popular' ? (
                                <Badge label={t('store.popular')} tone="info" size="sm" style={{ marginLeft: 6 }} />
                              ) : null}
                              {p.tag === 'best_value' ? (
                                <Badge label={t('store.bestValue')} tone="gold" size="sm" style={{ marginLeft: 6 }} />
                              ) : null}
                            </View>
                            <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: 2 }}>
                              {lexAmount(p.lex)} {t('store.lex')}
                              {bonus > 0 ? ` + ${bonus} ${t('store.bonus')}` : ''}
                            </Text>
                          </View>
                          <Text variant="h2" color={theme.accent}>
                            {IS_IOS && iapPrices[p.apple_product_id]
                              ? iapPrices[p.apple_product_id]
                              : formatPrice(p.price, p.currency)}
                          </Text>
                        </View>
                      </Card>
                    </Pressable>
                  </MotiView>
                );
              })}
            </View>

            {!IS_IOS && (
            <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl }}>
              {t('store.paymentMethod').toUpperCase()}
            </Text>
            )}
            {!IS_IOS && (
            <View style={{ marginTop: spacing.sm, gap: 6 }}>
              {methods.length === 0 ? (
                <Text variant="bodySmall" color={theme.textFaint}>
                  {t('store.noMethods')}
                </Text>
              ) : null}
              {methods.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setSelectedMethod(m.id)}
                    style={[styles.method, active && styles.methodActive]}
                  >
                    {m.logo ? (
                      <Image source={{ uri: m.logo }} style={styles.methodLogo} resizeMode="contain" />
                    ) : (
                      <View style={[styles.methodIcon, { backgroundColor: theme.bgGlassStrong }]}>
                        <Text variant="h3" color={theme.text}>
                          {m.short_name?.[0] ?? m.name[0]}
                        </Text>
                      </View>
                    )}
                    <Text variant="bodyLarge" color={theme.text} style={{ flex: 1, marginLeft: spacing.md }}>
                      {m.name}
                    </Text>
                    <View style={[styles.radio, active && styles.radioActive]}>
                      {active ? <View style={styles.radioInner} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            )}

            <Button
              label={paying ? t('common.loading') : t('store.buy', { label: pack?.name ?? '' })}
              onPress={onBuy}
              loading={paying}
              disabled={!pack || (!IS_IOS && !method)}
              haptic="heavy"
              iconLeft={<Ionicons name="lock-closed" size={16} color={theme.bg} />}
              style={{ marginTop: spacing.xl }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md }}>
              <Ionicons name="shield-checkmark-outline" size={14} color={theme.textFaint} />
              <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 6 }}>
                {t('settingsScreen.secured')}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceRow: { flexDirection: 'row', alignItems: 'center' },
  packRow: { flexDirection: 'row', alignItems: 'center' },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: theme.accent },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.accent },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
  },
  methodActive: { borderColor: theme.borderStrong, backgroundColor: 'rgba(217,180,65,0.06)' },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodLogo: { width: 40, height: 40, borderRadius: 20 },
});
