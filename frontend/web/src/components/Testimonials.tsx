"use client";

import { motion } from "framer-motion";

const testimonials = [
  {
    quote:
      "I was stopped at a checkpoint and didn't know my rights. I opened PocketLoya and in 30 seconds I knew exactly what the police could and couldn't do.",
    name: "Jean-Pierre M.",
    location: "Douala",
    lang: "French",
  },
  {
    quote:
      "My landlord wanted to double the rent mid-contract. PocketLoya showed me the exact law that protects me. I shared the citation with him and he backed down.",
    name: "Amina T.",
    location: "Yaoundé",
    lang: "English",
  },
  {
    quote:
      "I couldn't afford a lawyer but I needed to know my rights at work. PocketLoya explained everything clearly, with the law to back it up.",
    name: "Nkeng B.",
    location: "Bamenda",
    lang: "English",
  },
];

export function Testimonials() {
  return (
    <section className="relative py-24 md:py-32 bg-midnight-800/40">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            Stories
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            Real people,{" "}
            <span className="text-gold-500">real rights protected</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.blockquote
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                className="text-gold-500/30 mb-3"
              >
                <path
                  d="M10 8c-1.1 0-2 .9-2 2v6h6v-6h-2c0-2.21 1.79-4 4-4V4c-3.31 0-6 2.69-6 6zm-8 2v6h6v-6H6c0-2.21 1.79-4 4-4V4C6.69 4 4 6.69 4 10h-2z"
                  fill="currentColor"
                />
              </svg>
              <p className="text-sm text-ivory-200 leading-relaxed italic">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ivory-100">{t.name}</p>
                  <p className="text-xs text-ivory-400">{t.location}</p>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full border border-gold-500/20 text-gold-400">
                  {t.lang}
                </span>
              </div>
            </motion.blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
