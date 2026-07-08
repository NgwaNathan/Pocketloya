"use client";

import { motion } from "framer-motion";

export function CTA() {
  return (
    <section id="download" className="relative py-24 md:py-32">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gold-500/5 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-3xl px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            The law should not feel foreign
            <br />
            <span className="text-gold-500">in your own country</span>
          </h2>
          <p className="mt-6 text-lg text-ivory-300 max-w-xl mx-auto leading-relaxed">
            Download PocketLoya and start asking about your rights — for free.
            Available on iOS and Android.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#"
              className="inline-flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-6 py-3 hover:bg-white/10 transition"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#FAF7F0">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
              </svg>
              <div className="text-left">
                <p className="text-[10px] text-ivory-400 leading-none">
                  Download on the
                </p>
                <p className="text-sm font-semibold text-ivory-100">
                  App Store
                </p>
              </div>
            </a>
            <a
              href="#"
              className="inline-flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-6 py-3 hover:bg-white/10 transition"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#FAF7F0">
                <path d="M3 20.5v-17c0-.59.34-1.11.84-1.35l9.11 9.34-9.1 9.35c-.5-.25-.85-.77-.85-1.34zm13.81-5.38L6.05 21.19l8.24-8.24 2.52 2.17zm.97-.84l-2.52-2.17 2.52-2.17 2.83 1.62c.52.3.52 1.01 0 1.31l-2.83 1.41zm-3.49-3.01L6.05 3.1l10.76 6.07-2.52 2.1z" />
              </svg>
              <div className="text-left">
                <p className="text-[10px] text-ivory-400 leading-none">
                  Get it on
                </p>
                <p className="text-sm font-semibold text-ivory-100">
                  Google Play
                </p>
              </div>
            </a>
          </div>

          {/* Expansion note */}
          <div className="mt-16 inline-flex items-center gap-3 rounded-full border border-gold-500/15 bg-gold-500/5 px-6 py-3">
            <span className="text-lg">🇨🇲</span>
            <p className="text-sm text-ivory-300">
              Currently available in{" "}
              <span className="text-gold-400 font-medium">Cameroon</span>. UAE,
              Nigeria, and more coming soon.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
