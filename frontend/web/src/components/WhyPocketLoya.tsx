"use client";

import { motion } from "framer-motion";

const rows = [
  {
    capability: "Grounded in Cameroonian law",
    pocketloya: "Trained on the Penal Code, Labour Code, OHADA Acts and more — answers cite the actual article.",
    chatgpt: "General world knowledge; vague or wrong on Cameroonian specifics.",
  },
  {
    capability: "Verifiable sources",
    pocketloya: "Every answer can show the exact statute it's based on, so you can trust and check it.",
    chatgpt: "No sources — and it can confidently make law up.",
  },
  {
    capability: "Personalised to you",
    pocketloya: "Daily legal tips and conversation starters tuned to your job, home and situation.",
    chatgpt: "One-size-fits-all. It waits for you to know what to ask.",
  },
  {
    capability: "Speaks your language",
    pocketloya: "Natural English & French, written for everyday Cameroonians — not legalese.",
    chatgpt: "Generic phrasing, not localised.",
  },
  {
    capability: "There in the moment",
    pocketloya: "One-tap voice call and hands-free Siri for checkpoints, disputes, emergencies.",
    chatgpt: "A chat box you have to type into.",
  },
  {
    capability: "Real legal documents",
    pocketloya: "Generate and analyse contracts and notices from local templates — download as editable Word or PDF.",
    chatgpt: "Generic drafts with no local grounding, no review of yours.",
  },
  {
    capability: "Bring your own document",
    pocketloya: "Share a message, photo or PDF straight from any app and ask about it on the spot.",
    chatgpt: "Copy-paste only; can't take a shared file from your phone.",
  },
];

export function WhyPocketLoya() {
  return (
    <section id="why" className="relative py-24 md:py-32 bg-midnight-800/40">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            Why PocketLoya
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            A general chatbot guesses.{" "}
            <span className="text-gold-500">PocketLoya knows the law.</span>
          </h2>
          <p className="mt-4 text-ivory-400 max-w-2xl mx-auto">
            ChatGPT is brilliant at everything in general — and risky for your
            rights in particular. PocketLoya is built for one job: Cameroonian
            law, with sources, in your language.
          </p>
        </motion.div>

        <div className="overflow-hidden rounded-2xl border border-gold-500/15">
          {/* Header row */}
          <div className="grid grid-cols-3 bg-midnight-800/80 border-b border-gold-500/15">
            <div className="p-4 md:p-5" />
            <div className="p-4 md:p-5 text-center">
              <span className="font-serif text-lg md:text-xl font-bold text-gold-400">
                PocketLoya
              </span>
            </div>
            <div className="p-4 md:p-5 text-center">
              <span className="text-sm md:text-base font-medium text-ivory-400">
                ChatGPT &amp; generic AI
              </span>
            </div>
          </div>

          {rows.map((r, i) => (
            <motion.div
              key={r.capability}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className={`grid grid-cols-3 ${
                i % 2 === 0 ? "bg-midnight-800/30" : "bg-transparent"
              } border-b border-gold-500/8 last:border-0`}
            >
              <div className="p-4 md:p-5 text-sm font-semibold text-ivory-200">
                {r.capability}
              </div>
              <div className="p-4 md:p-5 border-l border-gold-500/10">
                <div className="flex gap-2">
                  <span className="text-gold-400 shrink-0">✓</span>
                  <span className="text-sm text-ivory-300 leading-relaxed">
                    {r.pocketloya}
                  </span>
                </div>
              </div>
              <div className="p-4 md:p-5 border-l border-gold-500/10">
                <div className="flex gap-2">
                  <span className="text-ivory-500 shrink-0">✕</span>
                  <span className="text-sm text-ivory-500 leading-relaxed">
                    {r.chatgpt}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-ivory-500">
          Not sure? Ask both the same Cameroonian legal question — then check who
          can show you the law.
        </p>
      </div>
    </section>
  );
}
