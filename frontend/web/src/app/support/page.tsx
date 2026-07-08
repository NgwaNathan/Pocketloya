import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Get help with PocketLoya — contact support, billing and LEX credits, account questions, and answers to common questions.",
};

const faqs = [
  {
    q: "How do I get started?",
    a: "Download PocketLoya, sign up with your phone number, and you'll receive free LEX credits to start asking legal questions right away — in English or French.",
  },
  {
    q: "What are LEX credits?",
    a: "LEX is PocketLoya's pay-as-you-go credit. Questions, voice calls and document tools use a small amount of LEX. You can top up anytime with MTN Mobile Money or Orange Money.",
  },
  {
    q: "What is PocketLoya Pro?",
    a: "Pro is an optional monthly subscription that includes a LEX allowance plus premium legal documents and voices. You can subscribe or cancel anytime from the app — there's no lock-in.",
  },
  {
    q: "How do I generate or review a document?",
    a: "Open Documents in the app. Pick a template (contract, demand notice, NDA and more) to generate one you can download as an editable Word file or PDF, or upload a document to have its clauses analysed in plain language.",
  },
  {
    q: "Which languages are supported?",
    a: "PocketLoya works in English and French. Answers and voices follow your chosen language.",
  },
  {
    q: "Is PocketLoya a replacement for a lawyer?",
    a: "No. PocketLoya provides legal information and document assistance grounded in Cameroonian law, but it is not a substitute for advice from a licensed attorney on complex or high-stakes matters. Always consult a qualified lawyer for court representation.",
  },
  {
    q: "I found a wrong or missing citation. What do I do?",
    a: "You can flag an incorrect citation directly in the app. Reports are reviewed to make the AI more accurate over time.",
  },
  {
    q: "How do payments and refunds work?",
    a: "Credits and subscriptions are paid via MTN Mobile Money or Orange Money. Purchases are final and non-refundable unless required by applicable law.",
  },
  {
    q: "How do I delete my account?",
    a: "Go to Settings in the app and choose Delete Account. This permanently removes your account and associated data. You can also email us and we'll help.",
  },
];

export default function Support() {
  return (
    <>
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-4xl px-6">
          {/* Header */}
          <h1 className="font-serif text-4xl md:text-6xl font-bold text-ivory-100 leading-tight">
            How can we <span className="text-gold-500">help?</span>
          </h1>
          <p className="mt-6 text-lg text-ivory-300 max-w-2xl leading-relaxed">
            We&rsquo;re here to help you get the most out of PocketLoya. Reach out
            anytime, or browse the common questions below.
          </p>

          {/* Contact cards */}
          <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gold-500/15 bg-gold-500/5 p-6">
              <h2 className="font-serif text-2xl font-bold text-ivory-100">
                Contact Support
              </h2>
              <p className="mt-3 text-ivory-400 leading-relaxed">
                Questions, problems, or feedback? Email us and we&rsquo;ll get back
                to you, usually within 1&ndash;2 business days.
              </p>
              <a
                href="mailto:support@pocketloya.com"
                className="mt-5 inline-flex rounded-full bg-gold-500 px-6 py-3 text-sm font-semibold text-midnight-900 hover:bg-gold-400 transition"
              >
                support@pocketloya.com
              </a>
            </div>

            <div className="rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6">
              <h2 className="font-serif text-2xl font-bold text-ivory-100">
                Billing &amp; Payments
              </h2>
              <p className="mt-3 text-ivory-400 leading-relaxed">
                Help with LEX credits, top-ups, PocketLoya Pro, or a payment that
                didn&rsquo;t go through.
              </p>
              <a
                href="mailto:billing@pocketloya.com"
                className="mt-5 inline-flex rounded-full border border-gold-500/30 px-6 py-3 text-sm font-semibold text-ivory-100 hover:border-gold-500/60 hover:text-gold-400 transition"
              >
                billing@pocketloya.com
              </a>
            </div>
          </section>

          {/* FAQ */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 space-y-4">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6 open:bg-midnight-800"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ivory-100">
                    {f.q}
                    <span className="ml-4 text-gold-500 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-ivory-400 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Quick links */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              More
            </h2>
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              <a href="/about" className="text-ivory-300 hover:text-gold-400 transition">
                About PocketLoya
              </a>
              <span className="text-ivory-500">·</span>
              <a href="/privacy" className="text-ivory-300 hover:text-gold-400 transition">
                Privacy Policy
              </a>
              <span className="text-ivory-500">·</span>
              <a href="/terms" className="text-ivory-300 hover:text-gold-400 transition">
                Terms of Service
              </a>
            </div>
          </section>

          {/* Disclaimer */}
          <section className="mt-16 rounded-2xl border border-ivory-400/10 bg-midnight-800/40 p-6">
            <h2 className="font-semibold text-ivory-200">AI Disclaimer</h2>
            <p className="mt-2 text-sm text-ivory-400 leading-relaxed">
              PocketLoya is AI-powered and trained on the laws of Cameroon. It
              provides general legal information, not legal advice. AI-generated
              responses may contain errors. Always confirm critical decisions
              with a licensed lawyer.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
