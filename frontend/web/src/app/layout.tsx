import type { Metadata } from "next";
import "./globals.css";

const SOCIAL_DESCRIPTION =
  "PocketLoya is your AI lawyer for Cameroon. Ask about your rights in English or French and get clear answers backed by the actual law — the Penal Code, Labour Code, OHADA Acts and more. Generate and analyse contracts, download editable Word or PDF documents, and call your AI lawyer for help on the spot.";

export const metadata: Metadata = {
  title: {
    default: "PocketLoya — Justice in Your Pocket",
    template: "%s | PocketLoya",
  },
  description: SOCIAL_DESCRIPTION,
  applicationName: "PocketLoya",
  category: "Legal",
  keywords: [
    "PocketLoya",
    "legal AI",
    "AI lawyer",
    "AI lawyer Cameroon",
    "Cameroon law",
    "Cameroonian law",
    "droit camerounais",
    "droits Cameroun",
    "avocat IA",
    "legal assistant",
    "know your rights",
    "Cameroon legal help",
    "pocket lawyer",
    "OHADA",
    "labour code Cameroon",
    "legal documents Cameroon",
    "contract analysis",
  ],
  metadataBase: new URL("https://pocketloya.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "https://pocketloya.com",
    locale: "en_US",
    alternateLocale: ["fr_FR"],
    siteName: "PocketLoya",
    title: "PocketLoya — Your AI Lawyer for Cameroon",
    description: SOCIAL_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "PocketLoya — Your AI Lawyer for Cameroon",
    description:
      "Ask your rights in English or French, get answers backed by Cameroonian law, generate & analyse legal documents, and call your AI lawyer.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "PocketLoya",
    applicationCategory: "Legal AI assistant",
    operatingSystem: "iOS, Android",
    url: "https://pocketloya.com",
    description: SOCIAL_DESCRIPTION,
    inLanguage: ["en", "fr"],
    areaServed: { "@type": "Country", name: "Cameroon" },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "XAF",
      description:
        "Free to start with pay-as-you-go LEX credits; PocketLoya Pro subscription available.",
    },
    publisher: {
      "@type": "Organization",
      name: "Kunshort Company Limited",
      url: "https://pocketloya.com",
    },
  };

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
