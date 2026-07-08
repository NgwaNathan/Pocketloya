import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "About PocketLoya",
  description:
    "Learn about PocketLoya — the AI legal assistant making Cameroonian law accessible to everyone.",
};

export default function About() {
  return (
    <>
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-4xl px-6">
          {/* Header */}
          <h1 className="font-serif text-4xl md:text-6xl font-bold text-ivory-100 leading-tight">
            Making the law{" "}
            <span className="text-gold-500">speak your language</span>
          </h1>
          <p className="mt-6 text-lg text-ivory-300 max-w-2xl leading-relaxed">
            PocketLoya was born from a simple observation: most people in
            Cameroon don&rsquo;t know the laws that govern their daily lives — not
            because they don&rsquo;t care, but because the law has never been
            accessible to them.
          </p>

          {/* Mission */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              Our Mission
            </h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6">
                <h3 className="font-serif text-2xl font-bold text-ivory-100">
                  Access to Justice
                </h3>
                <p className="mt-3 text-ivory-400 leading-relaxed">
                  Legal knowledge should not be a privilege. PocketLoya
                  translates the law into plain words that every citizen can
                  understand — in English and French.
                </p>
              </div>
              <div className="rounded-2xl border border-gold-500/10 bg-midnight-800/60 p-6">
                <h3 className="font-serif text-2xl font-bold text-ivory-100">
                  Empowerment Through Knowledge
                </h3>
                <p className="mt-3 text-ivory-400 leading-relaxed">
                  When you know your rights, you can stand up for yourself — at
                  a checkpoint, with your landlord, at your workplace, or in any
                  situation where the law applies.
                </p>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              How PocketLoya Works
            </h2>
            <div className="mt-6 space-y-6">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gold-500/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-gold-500">AI</span>
                </div>
                <div>
                  <h3 className="font-semibold text-ivory-100">
                    AI Trained on Cameroonian Law
                  </h3>
                  <p className="mt-1 text-ivory-400 leading-relaxed">
                    Our AI has been trained on the Civil Code, Penal Code, Labor
                    Code, Constitution, and hundreds of Cameroonian statutes and
                    regulations. It generates answers with references you can
                    verify.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gold-500/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-gold-500">📞</span>
                </div>
                <div>
                  <h3 className="font-semibold text-ivory-100">
                    Your AI Lawyer, On Call
                  </h3>
                  <p className="mt-1 text-ivory-400 leading-relaxed">
                    Type, speak, or call PocketLoya and get instant legal
                    guidance — even mid-crisis. You can also generate contracts
                    and notices or analyze a document, right in the app.
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gold-500/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-gold-500">🔍</span>
                </div>
                <div>
                  <h3 className="font-semibold text-ivory-100">
                    Community-Verified Citations
                  </h3>
                  <p className="mt-1 text-ivory-400 leading-relaxed">
                    Users can flag incorrect citations. Corrections are reviewed
                    to make the AI more accurate over time.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Expansion */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              Where We&rsquo;re Going
            </h2>
            <div className="mt-6 rounded-2xl border border-gold-500/15 bg-gold-500/5 p-8">
              <h3 className="font-serif text-2xl font-bold text-ivory-100">
                Cameroon Today. Africa Tomorrow.
              </h3>
              <p className="mt-4 text-ivory-300 leading-relaxed">
                PocketLoya currently supports the laws of{" "}
                <strong className="text-gold-400">Cameroon 🇨🇲</strong>. We are
                actively working to expand to{" "}
                <strong className="text-ivory-200">Nigeria</strong>,{" "}
                <strong className="text-ivory-200">Senegal</strong>,{" "}
                <strong className="text-ivory-200">Côte d&rsquo;Ivoire</strong>, and
                more countries across Africa.
              </p>
              <p className="mt-3 text-ivory-400">
                Our goal is to make legal knowledge accessible to every citizen
                on the continent — in the language they think in, on the phone
                they already have.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {[
                  { flag: "🇨🇲", name: "Cameroon", status: "Live" },
                  { flag: "🇳🇬", name: "Nigeria", status: "Coming 2026" },
                  { flag: "🇸🇳", name: "Senegal", status: "Coming 2027" },
                  { flag: "🇨🇮", name: "Côte d'Ivoire", status: "Coming 2027" },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="inline-flex items-center gap-2 rounded-full border border-gold-500/15 px-4 py-2"
                  >
                    <span className="text-lg">{c.flag}</span>
                    <span className="text-sm text-ivory-200">{c.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        c.status === "Live"
                          ? "bg-green-500/15 text-green-400"
                          : "bg-ivory-400/10 text-ivory-400"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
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

          {/* Contact */}
          <section className="mt-16">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold-500">
              Contact
            </h2>
            <p className="mt-4 text-ivory-400">
              Questions? Reach us at{" "}
              <a
                href="mailto:hello@pocketloya.com"
                className="text-gold-400 hover:text-gold-300 transition"
              >
                hello@pocketloya.com
              </a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
