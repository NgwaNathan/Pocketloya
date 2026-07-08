"use client";

import { motion } from "framer-motion";

const features = [
  {
    icon: "⚖️",
    title: "AI Legal Advice",
    description:
      "Ask anything about Cameroonian law — landlord disputes, police checkpoints, employment rights, contracts — and get clear, actionable answers.",
  },
  {
    icon: "🗣️",
    title: "Speak Your Language",
    description:
      "Type or speak in English or French. PocketLoya understands and replies in the language you're most comfortable with.",
  },
  {
    icon: "📜",
    title: "Real Legal Citations",
    description:
      "Every answer can be backed by actual law text. Toggle citations on to see exactly which statute or article supports the AI's response.",
  },
  {
    icon: "📞",
    title: "Your Lawyer on Speed Dial",
    description:
      'One tap to call your AI lawyer. Speak naturally and get instant legal guidance — even mid-crisis. Or say "Hey Siri, ask PocketLoya" hands-free.',
  },
  {
    icon: "💡",
    title: "Daily Legal Tips, Just for You",
    description:
      "Get a daily \"Did You Know?\" — a bite-sized legal fact picked for your life: your job, your rent, your business, your rights. Knowledge that reaches you before you need it.",
  },
  {
    icon: "✨",
    title: "Knows Where to Start",
    description:
      "Not sure what to ask? PocketLoya suggests conversation starters tailored to your situation, so the right legal question is always one tap away.",
  },
  {
    icon: "📄",
    title: "Document Generator",
    description:
      "Generate contracts, demand notices, NDAs and more — drafted like a senior lawyer would and grounded in the actual law. Download as an editable Word file or a polished PDF.",
  },
  {
    icon: "🔍",
    title: "Contract Analysis",
    description:
      "Upload any contract or legal document. PocketLoya flags risky clauses, checks legal compliance, and explains everything in plain language.",
  },
  {
    icon: "📤",
    title: "Share Straight Into It",
    description:
      "See a worrying message, a contract PDF, or a photo of a document? Share it into PocketLoya from any app — it lands ready to ask about or analyse, no copy-paste.",
  },
  {
    icon: "🔒",
    title: "Private & Secure",
    description:
      "Your conversations stay private. We never share your data with third parties. Biometric lock keeps your legal questions safe.",
  },
  {
    icon: "🎨",
    title: "Customize Your Lawyer",
    description:
      "Choose the voice, speed, and pitch of your AI lawyer. Make PocketLoya sound exactly how you want — professional, warm, or calm.",
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-24 md:py-32">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/15 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            Features
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            Everything you need to{" "}
            <span className="text-gold-500">know your rights</span>
          </h2>
          <p className="mt-4 text-ivory-400 max-w-xl mx-auto">
            Built for everyday citizens in Cameroon. No legal jargon, no
            expensive consultations — just clear answers when you need them.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="group rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6 hover:border-gold-500/25 hover:bg-midnight-800 transition-all duration-300"
            >
              <span className="text-3xl">{f.icon}</span>
              <h3 className="mt-4 font-semibold text-ivory-100">{f.title}</h3>
              <p className="mt-2 text-sm text-ivory-400 leading-relaxed">
                {f.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
