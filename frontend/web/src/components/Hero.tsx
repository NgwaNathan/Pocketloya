"use client";

import { motion } from "framer-motion";

export function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-gold-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/20 bg-gold-500/5 px-4 py-1.5 mb-8">
            <span className="w-2 h-2 rounded-full bg-gold-500 animate-pulse" />
            <span className="text-xs font-medium text-gold-400">
              Now live in Cameroon 🇨🇲
            </span>
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="font-serif text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-ivory-100 leading-[1.05] tracking-tight"
        >
          Justice in
          <br />
          <span className="text-gold-500">Your Pocket</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-6 text-lg md:text-xl text-ivory-300 max-w-2xl mx-auto leading-relaxed"
        >
          Your lawyer on speed dial — one that never sleeps, never bills by the
          hour, and speaks your language. PocketLoya is an AI legal assistant
          trained on the laws of Cameroon. Ask about your rights in{" "}
          <span className="text-gold-400 font-medium">English</span> or{" "}
          <span className="text-gold-400 font-medium">French</span> — and get
          instant, plain-language answers.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <a
            href="#download"
            className="rounded-full bg-gold-500 px-8 py-3.5 text-base font-semibold text-midnight-900 hover:bg-gold-400 transition shadow-lg shadow-gold-500/20"
          >
            Download for Free
          </a>
          <a
            href="#how-it-works"
            className="rounded-full border border-ivory-400/20 px-8 py-3.5 text-base font-medium text-ivory-200 hover:border-gold-500/40 hover:text-gold-400 transition"
          >
            See How It Works
          </a>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto"
        >
          {[
            { value: "3", label: "Languages" },
            { value: "24/7", label: "Available" },
            { value: "Free", label: "To Start" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-serif text-3xl font-bold text-gold-500">{stat.value}</p>
              <p className="text-xs text-ivory-400 mt-1">{stat.label}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
