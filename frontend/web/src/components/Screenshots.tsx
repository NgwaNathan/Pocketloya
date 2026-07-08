"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import Image from "next/image";

const screens = [
  {
    id: "chat",
    title: "AI Chat",
    description:
      "Ask any legal question and get a clear, plain-language answer backed by Cameroonian law.",
  },
  {
    id: "citations",
    title: "Legal Citations",
    description:
      "Every answer can reference real statutes and articles. Verify the AI's response yourself.",
  },
  {
    id: "voice",
    title: "Voice & Siri",
    description:
      "Ask hands-free using voice input or Siri integration. Perfect for urgent situations.",
  },
  {
    id: "history",
    title: "Conversations Saved",
    description:
      "All your past conversations are saved and searchable. Pick up right where you left off.",
  },
  {
    id: "documents",
    title: "Documents",
    description:
      "Generate legal documents from templates or upload contracts for AI-powered compliance analysis.",
  },
];

export function Screenshots() {
  const [active, setActive] = useState(0);

  return (
    <section id="screenshots" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-gold-500">
            App Preview
          </span>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            See PocketLoya <span className="text-gold-500">in action</span>
          </h2>
        </motion.div>

        <div className="flex flex-col lg:flex-row items-center gap-12">
          {/* Phone mockup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative flex-shrink-0"
          >
            {/* Screen content */}
            <div className="p-4 space-y-3">
              {active === 0 && (
                <Image
                  src={"/screenshots/your_ai_legal_advisor.png"}
                  alt="Your AI Legal Adviser"
                  width={400}
                  height={600}
                />
              )}
              {active === 1 && (
                <Image
                  src={"/screenshots/backed_by_legal_resources.png"}
                  alt="Backed by Legal Resources"
                  width={400}
                  height={600}
                />
              )}
              {active === 2 && (
                <Image
                  src={"/screenshots/talk_to_your_lawyer_anytime.png"}
                  alt="Talk to Your Lawyer Anytime"
                  width={400}
                  height={600}
                />
              )}
              {active === 3 && (
                <Image
                  src={"/screenshots/all_your_consulations_saved.png"}
                  alt="All Your Consultations Saved"
                  width={400}
                  height={600}
                />
              )}
              {active === 4 && (
                <Image
                  src={"/screenshots/understand_any_legal_document.png"}
                  alt="Understand Any Legal Document"
                  width={400}
                  height={600}
                />
              )}
            </div>
          </motion.div>

          {/* Feature list */}
          <div className="flex-1 space-y-3">
            {screens.map((screen, i) => (
              <button
                key={screen.id}
                onClick={() => setActive(i)}
                className={`w-full text-left p-5 rounded-xl border transition-all duration-300 ${
                  active === i
                    ? "border-gold-500/30 bg-gold-500/5"
                    : "border-gold-500/8 bg-transparent hover:border-gold-500/15"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                      active === i
                        ? "bg-gold-500 text-midnight-900"
                        : "bg-midnight-700 text-ivory-400"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3
                      className={`font-semibold transition ${
                        active === i ? "text-gold-400" : "text-ivory-200"
                      }`}
                    >
                      {screen.title}
                    </h3>
                    <p className="text-sm text-ivory-400 mt-0.5">
                      {screen.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
