"use client";

import { motion } from "framer-motion";

const steps = [
  {
    num: "01",
    title: "Ask Your Question",
    description:
      "Type, speak, or photograph a document — or tap a suggested starter picked for your situation. In English or French, whatever feels natural.",
  },
  {
    num: "02",
    title: "Get an Instant Answer",
    description:
      "PocketLoya's AI, trained on Cameroonian law, responds in plain language you can act on. Tap citations to verify.",
  },
  {
    num: "03",
    title: "Take It Further",
    description:
      "Need urgent help? Call PocketLoya and speak naturally. Need paperwork? Generate contracts and notices in minutes.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative py-24 md:py-32 bg-midnight-800/40"
    >
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            How It Works
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            Three steps to{" "}
            <span className="text-gold-500">legal clarity</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative"
            >
              <span className="font-serif text-6xl font-bold text-gold-500/15">
                {step.num}
              </span>
              <h3 className="mt-2 text-xl font-semibold text-ivory-100">
                {step.title}
              </h3>
              <p className="mt-3 text-ivory-400 leading-relaxed">
                {step.description}
              </p>
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-8 right-0 translate-x-1/2 w-8 text-gold-500/30">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
