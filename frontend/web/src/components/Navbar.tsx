"use client";

import Link from "next/link";
import { useState } from "react";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-midnight-900/80 border-b border-gold-500/10">
      <div className="mx-auto max-w-7xl px-6 flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <ScalesIcon />
          <span className="font-serif text-xl font-bold text-gold-500 tracking-wide">
            PocketLoya
          </span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          <Link href="/#features" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            Features
          </Link>
          <Link href="/#your-rights" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            Your Rights
          </Link>
          <Link href="/#why" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            Why PocketLoya
          </Link>
          <Link href="/#how-it-works" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            How It Works
          </Link>
          <Link href="/#pricing" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            Pricing
          </Link>
          <Link href="/about" className="text-sm text-ivory-300 hover:text-gold-400 transition">
            About
          </Link>
          <a
            href="#download"
            className="rounded-full bg-gold-500 px-5 py-2 text-sm font-semibold text-midnight-900 hover:bg-gold-400 transition"
          >
            Download App
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-ivory-100"
          aria-label="Toggle menu"
        >
          {open ? (
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M6 18L18 6" />
            </svg>
          ) : (
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gold-500/10 bg-midnight-900/95 backdrop-blur-xl px-6 py-4 space-y-3">
          <Link href="/#features" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            Features
          </Link>
          <Link href="/#your-rights" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            Your Rights
          </Link>
          <Link href="/#why" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            Why PocketLoya
          </Link>
          <Link href="/#how-it-works" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            How It Works
          </Link>
          <Link href="/#pricing" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            Pricing
          </Link>
          <Link href="/about" onClick={() => setOpen(false)} className="block text-ivory-200 hover:text-gold-400">
            About
          </Link>
          <a
            href="#download"
            onClick={() => setOpen(false)}
            className="inline-block rounded-full bg-gold-500 px-5 py-2 text-sm font-semibold text-midnight-900"
          >
            Download App
          </a>
        </div>
      )}
    </nav>
  );
}

function ScalesIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 100 100" fill="none">
      <circle cx="50" cy="50" r="48" stroke="#D9B441" strokeWidth="3" />
      <line x1="50" y1="20" x2="50" y2="75" stroke="#D9B441" strokeWidth="3" />
      <line x1="25" y1="35" x2="75" y2="35" stroke="#D9B441" strokeWidth="3" />
      <path d="M25 35 L18 55 H32 Z" fill="#D9B441" opacity="0.3" stroke="#D9B441" strokeWidth="2" />
      <path d="M75 35 L68 55 H82 Z" fill="#D9B441" opacity="0.3" stroke="#D9B441" strokeWidth="2" />
      <rect x="42" y="73" width="16" height="4" rx="2" fill="#D9B441" />
    </svg>
  );
}
