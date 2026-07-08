"use client";

import { motion } from "framer-motion";

const tiers = [
  {
    name: "Pay as you go",
    tagline: "Only pay for what you use",
    highlight: false,
    features: [
      "Ask legal questions in English or French",
      "Answers backed by real Cameroonian law",
      "Top up LEX anytime via MTN or Orange Money",
      "Voice calls & document tools, billed per use",
    ],
    cta: "Start free",
  },
  {
    name: "PocketLoya Pro",
    tagline: "Best for anyone who needs the law often",
    highlight: true,
    features: [
      "Everything in Pay as you go",
      "A monthly LEX allowance included",
      "Premium legal documents included each month",
      "Premium & custom voices",
      "Renew anytime with mobile money — no lock-in",
    ],
    cta: "Go Pro",
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-5xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            Pricing
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            Pay per question, or{" "}
            <span className="text-gold-500">go Pro</span>
          </h2>
          <p className="mt-4 text-ivory-400 max-w-xl mx-auto">
            Start free and top up as you go, or subscribe to PocketLoya Pro for a
            monthly LEX allowance plus premium documents and voices.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative rounded-2xl border p-8 ${
                tier.highlight
                  ? "border-gold-500/40 bg-gold-500/5"
                  : "border-gold-500/10 bg-midnight-800/60"
              }`}
            >
              {tier.highlight ? (
                <span className="absolute -top-3 left-8 rounded-full bg-gold-500 px-3 py-1 text-[11px] font-semibold text-midnight-900">
                  Most popular
                </span>
              ) : null}
              <h3 className="font-serif text-2xl font-bold text-ivory-100">
                {tier.name}
              </h3>
              <p className="mt-1 text-sm text-ivory-400">{tier.tagline}</p>

              <ul className="mt-6 space-y-3">
                {tier.features.map((f) => (
                  <li key={f} className="flex gap-3">
                    <span className="mt-1 text-gold-400 shrink-0">✓</span>
                    <span className="text-sm text-ivory-300 leading-relaxed">{f}</span>
                  </li>
                ))}
              </ul>

              <a
                href={tier.highlight ? "/buy?mode=plans" : "/buy"}
                className={`mt-8 inline-flex rounded-full px-7 py-3 text-sm font-semibold transition ${
                  tier.highlight
                    ? "bg-gold-500 text-midnight-900 hover:bg-gold-400 shadow-lg shadow-gold-500/20"
                    : "border border-gold-500/30 text-ivory-100 hover:border-gold-500/60"
                }`}
              >
                {tier.cta}
              </a>
            </motion.div>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-ivory-500">
          Top up in the app, or{" "}
          <a href="/buy" className="text-gold-400 underline hover:text-gold-300">
            buy LEX online
          </a>{" "}
          with card, MTN Mobile Money or Orange Money.
        </p>
      </div>
    </section>
  );
}
