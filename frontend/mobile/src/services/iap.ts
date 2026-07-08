/**
 * Apple In-App Purchase (StoreKit 2) wrapper around expo-iap (OpenIAP).
 *
 * Apple requires that digital credits (Lexes) and subscriptions be sold through
 * IAP on iOS. expo-iap is event-driven: requestPurchase() only *starts* the
 * purchase; the resulting transaction arrives via purchaseUpdatedListener. We
 * keep one global listener that, for every transaction (a fresh purchase or one
 * restored on relaunch):
 *   1. takes the StoreKit 2 signed transaction (purchaseToken / jwsRepresentation),
 *   2. POSTs it to the backend (verifyAppleTransaction) which verifies + credits,
 *   3. finishes the transaction once the backend confirms.
 *
 * Backend crediting is idempotent on the Apple transactionId, so re-verifying an
 * unfinished transaction is safe. Android keeps mobile money; this is iOS-only.
 */
import { Platform } from 'react-native';
import {
  initConnection,
  fetchProducts,
  requestPurchase,
  finishTransaction,
  getAvailablePurchases,
  purchaseUpdatedListener,
  purchaseErrorListener,
  type Purchase,
} from 'expo-iap';

import { verifyAppleTransaction, type AppleVerifyResponse } from './billingService';

/** Minimal product shape the UI needs (Apple-localized price keyed by product id). */
export type IapProduct = { id: string; displayPrice?: string | null };

/**
 * Thrown when a SKU isn't available from the App Store before we even start a
 * purchase — i.e. StoreKit returned no product for it. This turns StoreKit's
 * opaque "SKU not found" (raised deep inside requestPurchase) into an actionable
 * error: the product is almost always missing from App Store Connect, in a
 * non-purchasable state, or the bundle id / store region can't sell it. The
 * stable `code` lets callers show a tailored message.
 */
export class IapProductUnavailableError extends Error {
  code = 'E_IAP_PRODUCT_UNAVAILABLE';
  constructor(public sku: string) {
    super(`In-app product "${sku}" is not available from the App Store.`);
    this.name = 'IapProductUnavailableError';
  }
}

let connected = false;
let listenersReady = false;
// Resolves the in-flight requestPurchase() with its verified backend result.
let pending: { resolve: (r: AppleVerifyResponse) => void; reject: (e: unknown) => void } | null = null;

/** StoreKit 2 signed transaction (JWS) from a purchase. */
function jwsFrom(purchase: Purchase): string | null {
  const p = purchase as unknown as Record<string, unknown>;
  return (p.purchaseToken as string) ?? (p.jwsRepresentation as string) ?? null;
}

async function verifyAndFinish(purchase: Purchase): Promise<AppleVerifyResponse | null> {
  const jws = jwsFrom(purchase);
  if (!jws) return null;
  const res = await verifyAppleTransaction(jws);
  // Finish only after the backend has credited — otherwise StoreKit would drop
  // the transaction before we record it. isConsumable is an Android concern;
  // on iOS finishing behaves the same for packs and subscriptions.
  await finishTransaction({ purchase, isConsumable: true });
  return res;
}

function ensureListeners() {
  if (listenersReady) return;
  listenersReady = true;

  purchaseUpdatedListener(async (purchase) => {
    try {
      const res = await verifyAndFinish(purchase);
      if (pending) {
        if (res) pending.resolve(res);
        else pending.reject(new Error('Missing StoreKit transaction signature'));
        pending = null;
      }
    } catch (e) {
      if (pending) {
        pending.reject(e);
        pending = null;
      }
    }
  });

  purchaseErrorListener((error) => {
    if (pending) {
      pending.reject(error);
      pending = null;
    }
  });
}

async function ensureConnection(): Promise<void> {
  ensureListeners();
  if (connected) return;
  await initConnection();
  connected = true;
}

/** Fetch StoreKit product metadata (for localized Apple prices) by sku. */
export async function fetchIapProducts(skus: string[]): Promise<IapProduct[]> {
  if (Platform.OS !== 'ios' || skus.length === 0) return [];
  await ensureConnection();
  return ((await fetchProducts({ skus, type: 'in-app' })) ?? []) as IapProduct[];
}

export async function fetchIapSubscriptions(skus: string[]): Promise<IapProduct[]> {
  if (Platform.OS !== 'ios' || skus.length === 0) return [];
  await ensureConnection();
  return ((await fetchProducts({ skus, type: 'subs' })) ?? []) as IapProduct[];
}

/**
 * Confirm StoreKit actually has the product before we arm a purchase. Without
 * this, requestPurchase() with an unknown sku throws the opaque "SKU not found"
 * only after we've set up the pending listener. Throwing here keeps the failure
 * clean (no dangling pending) and informative.
 */
async function assertSkuAvailable(sku: string, type: 'in-app' | 'subs'): Promise<void> {
  const products = (await fetchProducts({ skus: [sku], type })) ?? [];
  const found = products.some((p) => (p as { id?: string }).id === sku);
  if (!found) throw new IapProductUnavailableError(sku);
}

function awaitNextPurchase(): Promise<AppleVerifyResponse> {
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
  });
}

/** Buy a consumable Lex pack; resolves once the backend has credited it. */
export async function purchaseLexPack(sku: string): Promise<AppleVerifyResponse> {
  await ensureConnection();
  await assertSkuAvailable(sku, 'in-app');
  const result = awaitNextPurchase();
  try {
    await requestPurchase({ request: { apple: { sku } }, type: 'in-app' });
  } catch (e) {
    if (pending) {
      pending.reject(e);
      pending = null;
    }
  }
  return result;
}

/** Subscribe to an auto-renewable plan; resolves once the backend activates it. */
export async function purchaseSubscription(sku: string): Promise<AppleVerifyResponse> {
  await ensureConnection();
  await assertSkuAvailable(sku, 'subs');
  const result = awaitNextPurchase();
  try {
    await requestPurchase({ request: { apple: { sku } }, type: 'subs' });
  } catch (e) {
    if (pending) {
      pending.reject(e);
      pending = null;
    }
  }
  return result;
}

/**
 * Re-verify and finish any transactions left unfinished by an interrupted flow
 * (app killed between purchase and backend verification). Safe on app start;
 * backend crediting is idempotent. With no pending request, the global listener
 * also picks these up — this is an explicit belt-and-suspenders pass.
 */
export async function reconcilePendingPurchases(): Promise<void> {
  if (Platform.OS !== 'ios') return;
  await ensureConnection();
  const purchases = await getAvailablePurchases();
  for (const purchase of purchases) {
    try {
      await verifyAndFinish(purchase);
    } catch {
      // Leave unfinished; will retry on the next reconcile.
    }
  }
}
