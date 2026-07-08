import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "PocketLoya privacy policy — how we collect, use, and protect your data.",
};

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" lastUpdated="May 1, 2026">
      <h2>1. Information We Collect</h2>

      <h3>Account Information</h3>
      <p>
        When you register, we collect your phone number and country. You may
        optionally provide your name.
      </p>

      <h3>Usage Data</h3>
      <p>
        We collect information about how you use the App, including questions
        asked, features used, and session data. This helps us improve the
        service and the AI&rsquo;s accuracy.
      </p>

      <h3>Device Information</h3>
      <p>
        We may collect device type, operating system version, and language
        settings to optimize your experience.
      </p>

      <h3>Voice Data</h3>
      <p>
        When you use voice features, audio is processed to convert speech to
        text. We do not store raw audio recordings after processing.
      </p>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To provide and improve the AI legal assistance service</li>
        <li>To process credit purchases and payments</li>
        <li>To send important notifications about your account</li>
        <li>To detect and prevent fraud or abuse</li>
        <li>To improve AI accuracy based on anonymized usage patterns</li>
      </ul>

      <h2>3. Information Sharing</h2>
      <p>We do not sell your personal data. We may share information with:</p>
      <ul>
        <li>
          <strong>Payment processors:</strong> To process credit purchases.
          PocketLoya never stores your payment card details.
        </li>
        <li>
          <strong>Legal authorities:</strong> When required by applicable law.
        </li>
      </ul>

      <h2>4. Data Security</h2>
      <p>
        We implement industry-standard security measures to protect your data,
        including encryption in transit and at rest. The App supports biometric
        authentication (Face ID / Touch ID) for additional security.
      </p>

      <h2>5. Data Retention</h2>
      <p>
        We retain your account data and chat history as long as your account is
        active. You may request deletion of your account and associated data at
        any time by contacting us.
      </p>

      <h2>6. Your Rights</h2>
      <p>You have the right to:</p>
      <ul>
        <li>Access the personal data we hold about you</li>
        <li>Request correction of inaccurate data</li>
        <li>Request deletion of your data</li>
        <li>Export your chat history</li>
        <li>Opt out of non-essential notifications</li>
      </ul>

      <h2>7. Children&rsquo;s Privacy</h2>
      <p>
        PocketLoya is not intended for children under 16. We do not knowingly
        collect information from children.
      </p>

      <h2>8. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will notify you
        of significant changes through the App.
      </p>

      <h2>9. Contact</h2>
      <p>
        For privacy-related questions, contact us at{" "}
        <a href="mailto:privacy@pocketloya.com">privacy@pocketloya.com</a>.
      </p>
    </LegalLayout>
  );
}
