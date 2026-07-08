import { ImageResponse } from "next/og";

export const alt =
  "PocketLoya — AI legal assistant for Cameroon. Know your rights in English & French.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Branded social-share card rendered for every link to the site (WhatsApp,
// X/Twitter, Facebook, LinkedIn, iMessage, etc.). Generated at build time.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #0A1929 0%, #0d2137 55%, #11304c 100%)",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Brand row */}
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              display: "flex",
              width: 70,
              height: 70,
              borderRadius: 18,
              background: "#D9B441",
              alignItems: "center",
              justifyContent: "center",
              color: "#0A1929",
              fontSize: 42,
              fontWeight: 800,
            }}
          >
            P
          </div>
          <div
            style={{
              display: "flex",
              color: "#F5EFE0",
              fontSize: 42,
              fontWeight: 700,
            }}
          >
            PocketLoya
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div
            style={{
              display: "flex",
              color: "#F5EFE0",
              fontSize: 82,
              fontWeight: 800,
              lineHeight: 1.04,
              maxWidth: 1000,
            }}
          >
            Justice in your pocket.
          </div>
          <div
            style={{
              display: "flex",
              color: "#D9B441",
              fontSize: 40,
              fontWeight: 600,
              maxWidth: 1000,
            }}
          >
            AI legal help for Cameroon — in English & French
          </div>
        </div>

        {/* Feature footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", color: "#9fb3c8", fontSize: 27, maxWidth: 860 }}>
            Ask your rights · Generate &amp; analyse documents · Call your AI lawyer
          </div>
          <div style={{ display: "flex", color: "#6f8aa3", fontSize: 26 }}>
            pocketloya.com
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
