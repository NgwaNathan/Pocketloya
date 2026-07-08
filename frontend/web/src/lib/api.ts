/**
 * Minimal browser client for the PocketLoya API, used by the web top-up flow.
 * The access token from phone+OTP login is held in sessionStorage for the
 * duration of the checkout (cleared when the tab closes).
 */
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "pl_access";

export function setToken(token: string) {
  if (typeof window !== "undefined") sessionStorage.setItem(TOKEN_KEY, token);
}
export function getToken(): string | null {
  return typeof window !== "undefined" ? sessionStorage.getItem(TOKEN_KEY) : null;
}
export function clearToken() {
  if (typeof window !== "undefined") sessionStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, opts: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(data?.detail ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export interface Country {
  id: number;
  long_name: string;
  country_code: string;
  currency: string;
  flag_emoji: string;
  placeholder_number: string;
}

export interface Package {
  id: number;
  name: string;
  description: string;
  price: number;
  lex: string;
  lex_reward: string;
  currency: string;
  tag: "" | "popular" | "best_value";
  is_default: boolean;
}

export interface SubscriptionPlan {
  id: number;
  name: string;
  description: string;
  price: number;
  period_days: number;
  lex_grant: string;
  premium_docs: boolean;
  premium_voices: boolean;
  included_doc_quota: number;
  currency: string;
  tag: "" | "popular" | "best_value";
  is_default: boolean;
}

export interface PaymentMethod {
  id: number;
  provider: string; // 'mtn' | 'orange'
  name: string;
  short_name: string;
}

export const fetchCountries = () => request<Country[]>("/api/countries/");

export const requestOtp = (country_id: number, phone_number: string) =>
  request("/api/auth/otp/request/", {
    method: "POST",
    body: JSON.stringify({ country_id, phone_number }),
  });

export const verifyOtp = (country_id: number, phone_number: string, code: string) =>
  request<{ access: string; refresh: string; user: { lex_balance?: number } }>(
    "/api/auth/otp/verify/",
    { method: "POST", body: JSON.stringify({ country_id, phone_number, code }) },
  );

export const fetchPackages = () => request<Package[]>("/api/billing/lex-packages/", {}, true);

export const fetchSubscriptionPlans = () =>
  request<SubscriptionPlan[]>("/api/billing/subscription-plans/", {}, true);

export const fetchPaymentMethods = () =>
  request<PaymentMethod[]>("/api/payments/methods/", {}, true);

/** Start a Stripe Checkout for either a Lex pack or a subscription plan. */
export const stripeCheckout = (body: { package_id: number } | { plan_id: number }) =>
  request<{ checkout_url: string; session_id: string }>(
    "/api/payments/stripe/checkout/",
    { method: "POST", body: JSON.stringify(body) },
    true,
  );

export const momoTopup = (package_id: number, provider: string, phone_number: string) =>
  request<{ transaction_id: string; status: string; message: string }>(
    "/api/payments/topup/",
    { method: "POST", body: JSON.stringify({ package_id, provider, phone_number }) },
    true,
  );

export const momoSubscribe = (plan_id: number, provider: string, phone_number: string) =>
  request<{ transaction_id: string; status: string; message: string }>(
    "/api/payments/subscribe/",
    { method: "POST", body: JSON.stringify({ plan_id, provider, phone_number }) },
    true,
  );
