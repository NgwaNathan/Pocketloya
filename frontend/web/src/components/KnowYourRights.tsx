"use client";

import { motion } from "framer-motion";

const rights = [
  {
    icon: "🛑",
    title: "At a checkpoint or stop",
    description:
      "Know what an officer is actually allowed to ask, search, and do — and what they aren't. PocketLoya gives you the law in plain words, in seconds, before the moment passes.",
  },
  {
    icon: "🤐",
    title: "The right to stay silent",
    description:
      "You are presumed innocent. You have the right to remain silent and the right to a lawyer. PocketLoya reminds you exactly what to say — and what you never have to.",
  },
  {
    icon: "🎥",
    title: "Record the scene",
    description:
      "Intimidation thrives in the dark. Tap once to capture a checkpoint stop or an encounter — PocketLoya analyses what's happening and tells you what the law says about it.",
  },
  {
    icon: "📍",
    title: "If you're detained",
    description:
      "How long can they hold you? When must you see a magistrate? Who can you call? PocketLoya walks you through the next 24 hours so you — and your family — are never left guessing.",
  },
];

export function KnowYourRights() {
  return (
    <section id="your-rights" className="relative py-24 md:py-32">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-[600px] h-[600px] rounded-full bg-gold-500/5 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            Stand on the law
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            When the police stop you,{" "}
            <span className="text-gold-500">fear shouldn&apos;t decide for you</span>
          </h2>
          <p className="mt-4 text-ivory-300 max-w-2xl mx-auto leading-relaxed">
            Across much of the world, an ordinary stop can turn into intimidation
            — or worse — simply because people don&apos;t know what protects them.
            The law is on your side, but only if you know it. PocketLoya puts your
            rights in your pocket, ready the instant you need them.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {rights.map((r, i) => (
            <motion.div
              key={r.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="group rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6 hover:border-gold-500/25 hover:bg-midnight-800 transition-all duration-300"
            >
              <span className="text-3xl">{r.icon}</span>
              <h3 className="mt-4 font-semibold text-ivory-100">{r.title}</h3>
              <p className="mt-2 text-sm text-ivory-400 leading-relaxed">
                {r.description}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 text-center text-sm text-ivory-500 max-w-2xl mx-auto"
        >
          Knowing your rights is the calmest, safest way to protect yourself. When
          a situation goes too far, turn the conversation into a case and reach a
          real, verified lawyer in minutes.
        </motion.p>
      </div>
    </section>
  );
}
