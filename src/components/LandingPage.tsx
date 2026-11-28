import React, { useEffect } from "react";
import "./landing/landing.css";
import { LandingNavbar } from "./landing/LandingNavbar";
import { HeroSection } from "./landing/HeroSection";
import { ProblemSection } from "./landing/ProblemSection";
import { ApproachSection } from "./landing/ApproachSection";
import { RecordReplaySection } from "./landing/RecordReplaySection";
import { FeaturesSection } from "./landing/FeaturesSection";
import { HowItWorksSection } from "./landing/HowItWorksSection";
import { IntegrationsSection } from "./landing/IntegrationsSection";
import { TransparencySection } from "./landing/TransparencySection";
import { UseCasesSection } from "./landing/UseCasesSection";
import { SecuritySection } from "./landing/SecuritySection";
import { PricingSection } from "./landing/PricingSection";
import { FAQSection } from "./landing/FAQSection";
import { FinalCTASection } from "./landing/FinalCTASection";
import { LandingFooter } from "./landing/LandingFooter";

interface LandingPageProps {
  onLaunch: (prompt?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunch }) => {
  useEffect(() => {
    // Ensure dark theme is applied to document root for the official Deep Charcoal + Electric Lime branding
    const prevTheme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "dark";
    return () => {
      if (prevTheme) {
        document.documentElement.dataset.theme = prevTheme;
      }
    };
  }, []);

  return (
    <div className="wc-landing">
      {/* Section 1: Navigation */}
      <LandingNavbar onLaunch={onLaunch} />

      <main id="top">
        {/* Section 2: Hero Section & Product Visualization */}
        <HeroSection onLaunch={onLaunch} />

        {/* Section 3: The Problem */}
        <ProblemSection />

        {/* Section 4: The WHISTLECODE Approach */}
        <ApproachSection />

<<<<<<< HEAD
        {/* Section 5: Record Once. Automate Again */}
        <RecordReplaySection />
=======
        <section className="feature-section" id="product">
          <div className="section-intro"><div className="eyebrow"><span className="eyebrow-dot" /> MADE FOR THE WORK YOU REPEAT</div><h2>A routine you<br />can trust.</h2><p>Start with a task you already know. Keep the plan and every decision in view.</p></div>
          <div className="capability-grid">{capabilities.map((item, index) => <article className={`capability-card capability-${index + 1}`} key={item.title}><div className="capability-icon" aria-hidden="true">0{index + 1}</div><span className="capability-number">WORKFLOW STEP</span><h3>{item.title}</h3><p>{item.text}</p><div className="capability-steps" aria-label={`${item.title}: ${item.steps.join(", then ")}`}>{item.steps.map((step, stepIndex) => <span className="capability-step" key={step}><i aria-hidden="true">{stepIndex + 1}</i>{step}</span>)}</div></article>)}</div>
        </section>
>>>>>>> origin/main

        {/* Section 6: Key Features */}
        <FeaturesSection />

        {/* Section 7: How It Works */}
        <HowItWorksSection />

        {/* Section 8: Integrations */}
        <IntegrationsSection />

        {/* Section 9: Agent Transparency and Control */}
        <TransparencySection />

        {/* Section 10: Use Cases */}
        <UseCasesSection />

        {/* Section 11: Security and User Control */}
        <SecuritySection />

        {/* Section 12: Pricing / Open Developer Preview */}
        <PricingSection onLaunch={() => onLaunch()} />

        {/* Section 13: FAQ */}
        <FAQSection />

        {/* Section 14: Final CTA */}
        <FinalCTASection onLaunch={() => onLaunch()} />
      </main>

      {/* Section 15: Footer */}
      <LandingFooter onLaunch={() => onLaunch()} />
    </div>
  );
};
