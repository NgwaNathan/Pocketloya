"use client";

import { motion } from "framer-motion";
import Image from "next/image";

export function SpeedDial() {
  return (
    <section className="relative py-20 md:py-28 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-gold-500/4 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          {/* Phone illustration */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-shrink-0"
          >
            <Image
              src={"/screenshots/talk_to_your_lawyer_anytime.png"}
              alt="Talk to your lawyer anytime"
              width={400}
              height={600}
            />
          </motion.div>

          {/* Text */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-1"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              Emergency Legal Help
            </span>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100 leading-tight">
              Your lawyer on <span className="text-gold-500">speed dial</span>
            </h2>
            <p className="mt-5 text-lg text-ivory-300 leading-relaxed max-w-lg">
              Stopped at a checkpoint? Landlord changed the locks? Boss refusing
              your pay? One tap to call PocketLoya. Speak naturally — the AI
              listens, understands, and tells you exactly what the law says.
            </p>

            <div className="mt-8 space-y-4">
              {[
                {
                  title: "Instant response",
                  text: "No waiting rooms, no appointments. Legal guidance in seconds, 24/7.",
                },
                {
                  title: "Works under pressure",
                  text: "Designed for real situations. Speak while it's happening — at a checkpoint, during a confrontation, in an emergency.",
                },
                {
                  title: "Never bills by the hour",
                  text: "One credit per call. That's it. No surprise fees, no retainers, no invoices.",
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-gold-500/15 flex items-center justify-center flex-shrink-0">
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#D9B441"
                      strokeWidth="3"
                    >
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-ivory-100">{item.title}</p>
                    <p className="text-sm text-ivory-400 mt-0.5">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <a
              href="#download"
              className="mt-8 inline-flex rounded-full bg-gold-500 px-7 py-3 text-sm font-semibold text-midnight-900 hover:bg-gold-400 transition shadow-lg shadow-gold-500/20"
            >
              Get PocketLoya Free
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
