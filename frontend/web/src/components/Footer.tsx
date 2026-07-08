import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-gold-500/10 bg-midnight-900">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <span className="font-serif text-xl font-bold text-gold-500">
              PocketLoya
            </span>
            <p className="mt-3 text-sm text-ivory-400 max-w-sm leading-relaxed">
              AI-powered legal assistant for Cameroon. Know your rights in
              English or French. Currently serving Cameroon — more
              countries coming soon.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-500 mb-3">
              Product
            </h4>
            <ul className="space-y-2 text-sm text-ivory-300">
              <li>
                <Link href="/#features" className="hover:text-gold-400 transition">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-gold-400 transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#screenshots" className="hover:text-gold-400 transition">
                  Screenshots
                </Link>
              </li>
              <li>
                <a href="#download" className="hover:text-gold-400 transition">
                  Download
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-500 mb-3">
              Legal
            </h4>
            <ul className="space-y-2 text-sm text-ivory-300">
              <li>
                <Link href="/about" className="hover:text-gold-400 transition">
                  About
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-gold-400 transition">
                  Support
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-gold-400 transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-gold-400 transition">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gold-500/8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-ivory-500">
            © {new Date().getFullYear()} PocketLoya. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-ivory-400">
              Live in Cameroon 🇨🇲 · Expanding soon
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
