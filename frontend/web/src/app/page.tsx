import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Features } from "@/components/Features";
import { KnowYourRights } from "@/components/KnowYourRights";
import { SpeedDial } from "@/components/SpeedDial";
import { HowItWorks } from "@/components/HowItWorks";
import { WhyPocketLoya } from "@/components/WhyPocketLoya";
import { Screenshots } from "@/components/Screenshots";
import { Pricing } from "@/components/Pricing";
import { Testimonials } from "@/components/Testimonials";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <KnowYourRights />
        <WhyPocketLoya />
        <SpeedDial />
        <HowItWorks />
        <Screenshots />
        <Pricing />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
