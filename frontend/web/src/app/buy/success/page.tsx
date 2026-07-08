export const metadata = {
  title: "Payment complete — PocketLoya",
  robots: { index: false },
};

export default function BuySuccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-midnight-900 px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gold-500/15 text-3xl text-gold-400">
          ✓
        </div>
        <h1 className="font-serif text-3xl font-bold text-ivory-100">Payment received</h1>
        <p className="mt-3 text-ivory-400">
          Your LEX will appear in your PocketLoya account within a few moments. You can close
          this page and head back to the app.
        </p>
        <a
          href="/"
          className="mt-8 inline-flex rounded-full border border-gold-500/30 px-7 py-3 text-sm font-semibold text-ivory-100 transition hover:border-gold-500/60"
        >
          Back to PocketLoya
        </a>
      </div>
    </main>
  );
}
