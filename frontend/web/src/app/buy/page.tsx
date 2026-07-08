"use client";

import { useEffect, useState } from "react";
import {
  ApiError,
  fetchCountries,
  fetchPackages,
  fetchPaymentMethods,
  fetchSubscriptionPlans,
  momoSubscribe,
  momoTopup,
  requestOtp,
  setToken,
  stripeCheckout,
  verifyOtp,
  type Country,
  type Package,
  type PaymentMethod,
  type SubscriptionPlan,
} from "@/lib/api";

type Step = "phone" | "otp" | "pay";
type Mode = "packs" | "plans";

const CURRENCY_SYMBOLS: Record<string, string> = { XAF: "F", XOF: "F" };

function formatPrice(price: number, currency: string): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const value = Math.round(price).toLocaleString();
  return symbol ? `${value} ${symbol}` : `${value} ${currency}`;
}

function lexAmount(decimalString: string): number {
  return Math.round(Number(decimalString) || 0);
}

export default function BuyPage() {
  const [step, setStep] = useState<Step>("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [countries, setCountries] = useState<Country[]>([]);
  const [countryId, setCountryId] = useState<number | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");

  const [mode, setMode] = useState<Mode>("packs");
  const [packages, setPackages] = useState<Package[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [selectedPack, setSelectedPack] = useState<number | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  // 'stripe' | 'mtn' | 'orange'
  const [selectedRail, setSelectedRail] = useState<string>("stripe");

  useEffect(() => {
    // Let the "Go Pro" CTA deep-link straight to the Pro plans tab.
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "plans") setMode("plans");
    }
    fetchCountries()
      .then((cs) => {
        setCountries(cs);
        if (cs[0]) setCountryId(cs[0].id);
      })
      .catch(() => setError("Could not load countries. Please try again later."));
  }, []);

  const country = countries.find((c) => c.id === countryId) ?? null;
  const pack = packages.find((p) => p.id === selectedPack) ?? null;
  const plan = plans.find((p) => p.id === selectedPlan) ?? null;

  const handleSendOtp = async () => {
    if (!countryId || !phone.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await requestOtp(countryId, phone.trim());
      setStep("otp");
      setNotice("We sent a 6-digit code to your phone.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send the code.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    if (!countryId || !code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await verifyOtp(countryId, phone.trim(), code.trim());
      setToken(res.access);
      const [pkgs, pls, pms] = await Promise.all([
        fetchPackages(),
        fetchSubscriptionPlans(),
        fetchPaymentMethods(),
      ]);
      setPackages(pkgs);
      setPlans(pls);
      setMethods(pms);
      const defPack = pkgs.find((p) => p.is_default) ?? pkgs[0];
      if (defPack) setSelectedPack(defPack.id);
      const defPlan = pls.find((p) => p.is_default) ?? pls[0];
      if (defPlan) setSelectedPlan(defPlan.id);
      setStep("pay");
      setNotice(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Invalid or expired code.");
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async () => {
    const item = mode === "packs" ? pack : plan;
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      if (selectedRail === "stripe") {
        const { checkout_url } = await stripeCheckout(
          mode === "packs" ? { package_id: item.id } : { plan_id: item.id },
        );
        window.location.href = checkout_url;
        return;
      }
      if (mode === "packs") {
        await momoTopup(item.id, selectedRail, phone.trim());
      } else {
        await momoSubscribe(item.id, selectedRail, phone.trim());
      }
      setNotice(
        mode === "packs"
          ? "Approve the payment prompt on your phone. Your LEX balance updates once it's confirmed."
          : "Approve the payment prompt on your phone. Your subscription activates once it's confirmed.",
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Payment could not be started.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-midnight-900 py-20 px-6">
      <div className="mx-auto max-w-lg">
        <a href="/" className="text-sm text-ivory-400 hover:text-ivory-200">
          ← Back to PocketLoya
        </a>
        <h1 className="mt-6 font-serif text-4xl font-bold text-ivory-100">Buy LEX</h1>
        <p className="mt-2 text-ivory-400">
          Sign in with your phone number and top up the same PocketLoya account you use in
          the app.
        </p>

        {error ? (
          <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="mt-6 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-sm text-gold-200">
            {notice}
          </div>
        ) : null}

        {/* Step 1 — phone */}
        {step === "phone" ? (
          <div className="mt-8 space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-widest text-gold-500">
              Country
            </label>
            <select
              value={countryId ?? ""}
              onChange={(e) => setCountryId(Number(e.target.value))}
              className="w-full rounded-xl border border-gold-500/20 bg-midnight-800 px-4 py-3 text-ivory-100"
            >
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag_emoji} {c.long_name} ({c.country_code})
                </option>
              ))}
            </select>

            <label className="block text-xs font-semibold uppercase tracking-widest text-gold-500">
              Phone number
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={country?.placeholder_number || "6XX XXX XXX"}
              className="w-full rounded-xl border border-gold-500/20 bg-midnight-800 px-4 py-3 text-ivory-100 placeholder:text-ivory-500"
            />

            <button
              onClick={handleSendOtp}
              disabled={busy || !phone.trim() || !countryId}
              className="w-full rounded-full bg-gold-500 px-7 py-3 text-sm font-semibold text-midnight-900 transition hover:bg-gold-400 disabled:opacity-50"
            >
              {busy ? "Sending…" : "Send code"}
            </button>
          </div>
        ) : null}

        {/* Step 2 — OTP */}
        {step === "otp" ? (
          <div className="mt-8 space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-widest text-gold-500">
              Verification code
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="w-full rounded-xl border border-gold-500/20 bg-midnight-800 px-4 py-3 text-center text-2xl tracking-[0.5em] text-ivory-100 placeholder:text-ivory-500"
            />
            <button
              onClick={handleVerify}
              disabled={busy || code.length < 4}
              className="w-full rounded-full bg-gold-500 px-7 py-3 text-sm font-semibold text-midnight-900 transition hover:bg-gold-400 disabled:opacity-50"
            >
              {busy ? "Verifying…" : "Verify & continue"}
            </button>
            <button
              onClick={() => setStep("phone")}
              className="w-full text-sm text-ivory-400 hover:text-ivory-200"
            >
              Use a different number
            </button>
          </div>
        ) : null}

        {/* Step 3 — pick pack / plan + pay */}
        {step === "pay" ? (
          <div className="mt-8 space-y-6">
            {/* Packs vs Pro plans toggle */}
            <div className="flex rounded-full border border-gold-500/20 bg-midnight-800/60 p-1">
              {(["packs", "plans"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    mode === m ? "bg-gold-500 text-midnight-900" : "text-ivory-300 hover:text-ivory-100"
                  }`}
                >
                  {m === "packs" ? "Lex packs" : "Pro plans"}
                </button>
              ))}
            </div>

            {mode === "packs" ? (
              <div className="space-y-3">
                {packages.map((p) => {
                  const active = selectedPack === p.id;
                  const bonus = lexAmount(p.lex_reward);
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPack(p.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border p-5 text-left transition ${
                        active
                          ? "border-gold-500/60 bg-gold-500/10"
                          : "border-gold-500/15 bg-midnight-800/60 hover:border-gold-500/30"
                      }`}
                    >
                      <div>
                        <div className="font-serif text-lg font-bold text-ivory-100">{p.name}</div>
                        <div className="text-sm text-ivory-400">
                          {lexAmount(p.lex)} LEX{bonus > 0 ? ` + ${bonus} bonus` : ""}
                        </div>
                      </div>
                      <div className="text-xl font-bold text-gold-400">
                        {formatPrice(p.price, p.currency)}
                      </div>
                    </button>
                  );
                })}
                {packages.length === 0 ? (
                  <p className="text-sm text-ivory-500">No packages available for your country.</p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3">
                {plans.map((p) => {
                  const active = selectedPlan === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPlan(p.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border p-5 text-left transition ${
                        active
                          ? "border-gold-500/60 bg-gold-500/10"
                          : "border-gold-500/15 bg-midnight-800/60 hover:border-gold-500/30"
                      }`}
                    >
                      <div>
                        <div className="font-serif text-lg font-bold text-ivory-100">{p.name}</div>
                        <div className="text-sm text-ivory-400">
                          {lexAmount(p.lex_grant)} LEX / {p.period_days} days
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold text-gold-400">
                          {formatPrice(p.price, p.currency)}
                        </div>
                        <div className="text-xs text-ivory-500">/ {p.period_days} days</div>
                      </div>
                    </button>
                  );
                })}
                {plans.length === 0 ? (
                  <p className="text-sm text-ivory-500">No plans available for your country.</p>
                ) : null}
              </div>
            )}

            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold-500">
                Payment method
              </div>
              <div className="space-y-2">
                <RailOption
                  active={selectedRail === "stripe"}
                  label="Card (Stripe)"
                  onClick={() => setSelectedRail("stripe")}
                />
                {methods.map((m) => (
                  <RailOption
                    key={m.id}
                    active={selectedRail === m.provider}
                    label={m.name}
                    onClick={() => setSelectedRail(m.provider)}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={busy || (mode === "packs" ? !pack : !plan)}
              className="w-full rounded-full bg-gold-500 px-7 py-3 text-sm font-semibold text-midnight-900 transition hover:bg-gold-400 disabled:opacity-50"
            >
              {busy
                ? "Processing…"
                : selectedRail === "stripe"
                  ? mode === "packs"
                    ? "Pay with card"
                    : "Subscribe with card"
                  : `${mode === "packs" ? "Pay" : "Subscribe"} with ${selectedRail.toUpperCase()}`}
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function RailOption({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
        active
          ? "border-gold-500/60 bg-gold-500/10"
          : "border-gold-500/15 bg-midnight-800/60 hover:border-gold-500/30"
      }`}
    >
      <span className="text-ivory-100">{label}</span>
      <span
        className={`h-4 w-4 rounded-full border-2 ${
          active ? "border-gold-500 bg-gold-500" : "border-ivory-500"
        }`}
      />
    </button>
  );
}
