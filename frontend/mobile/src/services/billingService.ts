/**
 * Billing + payments backend integration.
 * - Lex packages: GET /api/billing/lex-packages/
 * - Payment methods: GET /api/payments/methods/
 * - Top-up: POST /api/payments/topup/
 */
import { apiRequest } from './api';

export interface BackendPackage {
  id: number;
  name: string;
  description: string;
  /** Local-currency price (already FX-converted by the backend). */
  price: number;
  /** Base LEX granted. Comes as a decimal string. */
  lex: string;
  /** Bonus LEX awarded on purchase. Decimal string. */
  lex_reward: string;
  currency: string;
  tag: '' | 'popular' | 'best_value';
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  /** App Store Connect product id for this package (iOS IAP). Empty if not mirrored. */
  apple_product_id: string;
}

export interface BackendPaymentMethod {
  id: number;
  /** 'mtn' | 'orange' — the value the top-up endpoint expects. */
  provider: string;
  name: string;
  short_name: string;
  payment_class: string;
  logo: string | null;
}

export interface TopUpResponse {
  transaction_id: string;
  status: string;
  amount: number;
  message: string;
}

export function fetchLexPackages(): Promise<BackendPackage[]> {
  return apiRequest<BackendPackage[]>('/api/billing/lex-packages/');
}

export function fetchPaymentMethods(): Promise<BackendPaymentMethod[]> {
  return apiRequest<BackendPaymentMethod[]>('/api/payments/methods/');
}

export function initiateTopUp(params: {
  package_id: number;
  provider: string;
  phone_number: string;
}): Promise<TopUpResponse> {
  return apiRequest<TopUpResponse>('/api/payments/topup/', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// ── Subscriptions (PocketLoya Pro) ──────────────────────────────────────────

export interface BackendSubscriptionPlan {
  id: number;
  name: string;
  description: string;
  /** Local-currency price (already FX-converted). */
  price: number;
  period_days: number;
  lex_grant: string;
  premium_docs: boolean;
  premium_voices: boolean;
  included_doc_quota: number;
  currency: string;
  tag: '' | 'popular' | 'best_value';
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  /** App Store Connect auto-renewable subscription product id (iOS IAP). */
  apple_product_id: string;
}

export interface BackendSubscription {
  active: boolean;
  plan: string | null;
  expires_at: string | null;
  premium_docs: boolean;
  premium_voices: boolean;
  included_doc_quota: number;
  docs_remaining: number;
}

export function fetchSubscriptionPlans(): Promise<BackendSubscriptionPlan[]> {
  return apiRequest<BackendSubscriptionPlan[]>('/api/billing/subscription-plans/');
}

export function fetchSubscription(): Promise<BackendSubscription> {
  return apiRequest<BackendSubscription>('/api/billing/subscription/');
}

export function subscribe(params: {
  plan_id: number;
  provider: string;
  phone_number: string;
}): Promise<TopUpResponse> {
  return apiRequest<TopUpResponse>('/api/payments/subscribe/', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// ── Apple In-App Purchase (iOS) ─────────────────────────────────────────────

export interface AppleVerifyResponse {
  status: string;
  product_id: string;
  transaction_id: string;
  /** Updated wallet balance after crediting. */
  lex_balance: number;
}

/**
 * Send a StoreKit 2 signed transaction (jwsRepresentation) to the backend for
 * verification + crediting. Idempotent server-side, so safe to call again with
 * the same transaction (e.g. when finishing a pending transaction on relaunch).
 */
export function verifyAppleTransaction(jws: string): Promise<AppleVerifyResponse> {
  return apiRequest<AppleVerifyResponse>('/api/payments/apple/verify/', {
    method: 'POST',
    body: JSON.stringify({ transaction: jws }),
  });
}
