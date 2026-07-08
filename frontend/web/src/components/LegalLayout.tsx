import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function LegalLayout({
  title,
  lastUpdated,
  children,
}: {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="mx-auto max-w-3xl px-6">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-ivory-100">
            {title}
          </h1>
          <p className="mt-2 text-sm text-ivory-400">
            Last updated: {lastUpdated}
          </p>
          <div className="mt-10 prose-pocket">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
