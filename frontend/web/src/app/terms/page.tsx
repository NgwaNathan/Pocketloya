import type { Metadata } from "next";
import { LegalLayout } from "@/components/LegalLayout";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "PocketLoya terms of service — rules and guidelines for using our AI legal assistant.",
};

export default function Terms() {
  return (
    <LegalLayout title="Terms of Service" lastUpdated="May 1, 2026">
      <h2>1. Acceptance of Terms</h2>
      <p>
        By downloading, installing, or using PocketLoya (&ldquo;the App&rdquo;), you agree to
        be bound by these Terms of Service. If you do not agree, do not use the
        App.
      </p>

      <h2>2. Description of Service</h2>
      <p>
        PocketLoya is an AI-powered legal information service that provides
        general legal guidance based on the laws of Cameroon. The App is
        available in English and French.
      </p>

      <h2>3. Not Legal Advice</h2>
      <p>
        <strong>PocketLoya does not provide legal advice.</strong> The
        information provided by the AI is for general informational purposes
        only. It is not a substitute for professional legal counsel. For
        critical legal matters, you should consult a licensed lawyer.
      </p>

      <h2>4. User Accounts</h2>
      <p>
        To use PocketLoya, you must register with a valid phone number. You are
        responsible for maintaining the confidentiality of your account and for
        all activities that occur under your account.
      </p>

      <h2>5. Credits and Payments</h2>
      <p>
        PocketLoya operates on a credit system. New users receive free credits
        upon registration. Additional credits can be purchased through the App
        using supported payment methods (MTN Mobile Money, Orange Money, or
        card). All purchases are final and non-refundable unless required by
        applicable law.
      </p>

      <h2>6. Referral Program</h2>
      <p>
        Users may earn credits by referring others to the App. Both the referrer
        and the referred user receive bonus credits upon successful
        registration. PocketLoya reserves the right to modify or terminate the
        referral program at any time.
      </p>

      <h2>7. AI Accuracy</h2>
      <p>
        While we strive for accuracy, AI-generated responses may contain errors.
        We encourage users to report incorrect citations through the App.
        Reported corrections are reviewed to improve accuracy. PocketLoya makes
        no warranty regarding the completeness or accuracy of AI responses.
      </p>

      <h2>8. Acceptable Use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use the App for any illegal purpose</li>
        <li>Attempt to reverse-engineer or modify the App</li>
        <li>Impersonate another person</li>
        <li>Submit false or misleading information</li>
        <li>Abuse the referral system</li>
      </ul>

      <h2>9. Intellectual Property</h2>
      <p>
        All content, design, and technology in PocketLoya are owned by
        PocketLoya and its licensors. You may not copy, reproduce, or
        distribute any part of the App without permission.
      </p>

      <h2>10. Limitation of Liability</h2>
      <p>
        To the maximum extent permitted by law, PocketLoya shall not be liable
        for any indirect, incidental, special, or consequential damages arising
        from your use of the App, including any reliance on AI-generated
        information.
      </p>

      <h2>11. Governing Law</h2>
      <p>
        These Terms are governed by and construed in accordance with the laws
        of the Republic of Cameroon.
      </p>

      <h2>12. Changes to Terms</h2>
      <p>
        We may update these Terms from time to time. Continued use of the App
        after changes constitutes acceptance of the revised Terms.
      </p>

      <h2>13. Contact</h2>
      <p>
        For questions about these Terms, contact us at{" "}
        <a href="mailto:legal@pocketloya.com">legal@pocketloya.com</a>.
      </p>
    </LegalLayout>
  );
}
