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
  fetchSubscriptionPlans,
  fetchSubscription,
  fetchPaymentMethods,
  subscribe,
  type BackendSubscriptionPlan,
  type BackendSubscription,
  type BackendPaymentMethod,
} from '@/services/billingService';
import { fetchIapSubscriptions, purchaseSubscription } from '@/services/iap';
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

export default function Subscription() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [plans, setPlans] = useState<BackendSubscriptionPlan[]>([]);
  const [methods, setMethods] = useState<BackendPaymentMethod[]>([]);
  const [current, setCurrent] = useState<BackendSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  // iOS only: App Store localized price per apple_product_id.
  const [iapPrices, setIapPrices] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // On iOS, subscriptions go through Apple auto-renewable IAP — no mobile money.
      const [pl, pms, sub] = await Promise.all([
        fetchSubscriptionPlans(),
        IS_IOS ? Promise.resolve([] as BackendPaymentMethod[]) : fetchPaymentMethods(),
        fetchSubscription(),
      ]);
      setPlans(pl);
      setMethods(pms);
      setCurrent(sub);
      const defaultPlan = pl.find((p) => p.is_default) ?? pl[0];
      if (defaultPlan) setSelectedPlan(defaultPlan.id);
      if (pms[0]) setSelectedMethod(pms[0].id);

      if (IS_IOS) {
        const skus = pl.map((p) => p.apple_product_id).filter(Boolean);
        try {
          const products = await fetchIapSubscriptions(skus);
          const map: Record<string, string> = {};
          for (const prod of products) {
            map[prod.id] = prod.displayPrice ?? '';
          }
          setIapPrices(map);
          if (skus.length > 0 && products.length === 0) {
            console.warn('[iap] No App Store products returned for plans', skus);
          }
        } catch (e) {
          // Non-fatal for display (we fall back to backend prices), but log it —
          // empty/failed product loads are why a purchase later fails "SKU not found".
          console.warn('[iap] fetchIapSubscriptions failed', e);
        }
      }
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : t('subscription.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const plan = useMemo(() => plans.find((p) => p.id === selectedPlan) ?? null, [plans, selectedPlan]);
  const method = useMemo(() => methods.find((m) => m.id === selectedMethod) ?? null, [methods, selectedMethod]);

  // iOS: Apple auto-renewable subscription; backend verifies + activates.
  const onSubscribeIOS = async () => {
    if (!plan || !user) return;
    if (!plan.apple_product_id) {
      Alert.alert(t('subscription.failTitle'), t('subscription.failBody'));
      return;
    }
    setPaying(true);
    try {
      await purchaseSubscription(plan.apple_product_id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await load();
      router.back();
    } catch (e: any) {
      const code = e?.code ?? '';
      if (code === 'E_USER_CANCELLED' || code === 'E_USER_CANCELED') return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const msg =
        code === 'E_IAP_PRODUCT_UNAVAILABLE'
          ? t('subscription.unavailable')
          : e instanceof ApiError
            ? e.message
            : e?.message ?? t('subscription.failBody');
      Alert.alert(t('subscription.failTitle'), msg);
    } finally {
      setPaying(false);
    }
  };

  // Android / web: mobile money — each payment buys one period.
  const onSubscribeMoMo = async () => {
    if (!plan || !method || !user) return;
    setPaying(true);
    try {
      await subscribe({ plan_id: plan.id, provider: method.provider, phone_number: user.phone });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      Alert.alert(t('subscription.pendingTitle'), t('subscription.pendingBody', { provider: method.name }));
      setTimeout(() => load(), 4000);
      router.back();
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(t('subscription.failTitle'), e instanceof ApiError ? e.message : t('subscription.failBody'));
    } finally {
      setPaying(false);
    }
  };

  const onSubscribe = IS_IOS ? onSubscribeIOS : onSubscribeMoMo;

  const isActive = !!current?.active;
  const ctaLabel = isActive ? t('subscription.renew') : t('subscription.subscribe');

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack title={t('subscription.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        <Text variant="body" color={theme.textMuted}>
          {t('subscription.subtitle')}
        </Text>

        {/* Current status */}
        <Card variant="gold" padding={spacing.lg} style={{ marginTop: spacing.lg }}>
          <View style={styles.statusRow}>
            <Ionicons name={isActive ? 'star' : 'star-outline'} size={20} color={theme.accent} />
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <Text variant="overline" color={theme.accent}>
                {t('subscription.status')}
              </Text>
              {isActive ? (
                <>
                  <Text variant="h3" color={theme.text}>
                    {current?.plan}
                  </Text>
                  {current?.expires_at ? (
                    <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
                      {t('subscription.activeUntil', { date: new Date(current.expires_at).toLocaleDateString() })}
                    </Text>
                  ) : null}
                  {current && current.included_doc_quota > 0 ? (
                    <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
                      {t('subscription.docsRemaining', { n: current.docs_remaining })}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text variant="bodyLarge" color={theme.text}>
                  {t('subscription.notSubscribed')}
                </Text>
              )}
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
            <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl }}>
              {t('subscription.choosePlan')}
            </Text>
            <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
              {plans.map((p, idx) => {
                const active = selectedPlan === p.id;
                return (
                  <MotiView
                    key={p.id}
                    from={{ opacity: 0, translateY: 8 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: 'timing', duration: 300, delay: idx * 60 }}
                  >
                    <Pressable onPress={() => setSelectedPlan(p.id)}>
                      <Card variant={p.tag === 'best_value' ? 'gold' : 'glass'} padding={spacing.lg}>
                        <View style={styles.planRow}>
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
                            {p.description ? (
                              <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: 2 }}>
                                {p.description}
                              </Text>
                            ) : null}
                            <View style={{ marginTop: spacing.sm, gap: 2 }}>
                              {lexAmount(p.lex_grant) > 0 ? (
                                <Perk text={t('subscription.perkLex', { n: lexAmount(p.lex_grant) })} />
                              ) : null}
                              {p.included_doc_quota > 0 ? (
                                <Perk text={t('subscription.perkDocs', { n: p.included_doc_quota })} />
                              ) : null}
                              {p.premium_voices ? <Perk text={t('subscription.perkVoices')} /> : null}
                            </View>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text variant="h2" color={theme.accent}>
                              {IS_IOS && iapPrices[p.apple_product_id]
                                ? iapPrices[p.apple_product_id]
                                : formatPrice(p.price, p.currency)}
                            </Text>
                            <Text variant="caption" color={theme.textFaint}>
                              {t('subscription.perDays', { days: p.period_days })}
                            </Text>
                          </View>
                        </View>
                      </Card>
                    </Pressable>
                  </MotiView>
                );
              })}
              {plans.length === 0 ? (
                <Text variant="bodySmall" color={theme.textFaint}>
                  {t('subscription.noPlans')}
                </Text>
              ) : null}
            </View>

            {!IS_IOS && (
            <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl }}>
              {t('store.paymentMethod').toUpperCase()}
            </Text>
            )}
            {!IS_IOS && (
            <View style={{ marginTop: spacing.sm, gap: 6 }}>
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
              label={paying ? t('common.loading') : ctaLabel}
              onPress={onSubscribe}
              loading={paying}
              disabled={!plan || (!IS_IOS && !method)}
              haptic="heavy"
              iconLeft={<Ionicons name="star" size={16} color={theme.bg} />}
              style={{ marginTop: spacing.xl }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md }}>
              <Ionicons name="shield-checkmark-outline" size={14} color={theme.textFaint} />
              <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 6 }}>
                {t('subscription.renewNote')}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function Perk({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Ionicons name="checkmark-circle" size={14} color={theme.success} />
      <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 6 }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  planRow: { flexDirection: 'row', alignItems: 'center' },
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
  methodIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  methodLogo: { width: 40, height: 40, borderRadius: 20 },
});
