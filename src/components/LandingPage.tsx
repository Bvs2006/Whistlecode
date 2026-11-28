import React, { useEffect } from "react";
import "./landing/landing.css";
import { LandingNavbar } from "./landing/LandingNavbar";
import { HeroSection } from "./landing/HeroSection";
import { IntegrationsSection } from "./landing/IntegrationsSection";
import { VideoShowcaseSection } from "./landing/VideoShowcaseSection";
import { ChatPromptSection } from "./landing/ChatPromptSection";
import { WorkflowBuilderSection } from "./landing/WorkflowBuilderSection";
import { FeaturesSection } from "./landing/FeaturesSection";
import { WordmarkSection } from "./landing/WordmarkSection";
import { FAQSection } from "./landing/FAQSection";
import { LandingFooter } from "./landing/LandingFooter";

interface LandingPageProps {
  onLaunch: (prompt?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunch }) => {
  useEffect(() => {
    // Set theme to light/warm editorial for the official landing page design
    const prevTheme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "light";
    return () => {
      if (prevTheme) {
        document.documentElement.dataset.theme = prevTheme;
      }
    };
  }, []);

  return (
    <div className="wc-landing-page-root">
      {/* 1. Header & Navigation */}
      <LandingNavbar onLaunch={onLaunch} />

      <main id="top">
        {/* 2. Hero Section: 'Your computer history. Open to any AI.' */}
        <HeroSection onLaunch={onLaunch} />

        {/* 3. Partner / Ecosystem Integrations Strip */}
        <IntegrationsSection />

        {/* 4. Interactive Video / Timeline Scrubber: 'Set your AI free to do real work for you' */}
        <VideoShowcaseSection />

        {/* 5. Prompt / Chat Studio: 'Say it in your own words' */}
        <ChatPromptSection onLaunch={onLaunch} />

        {/* 6. Visual Flowchart Builder: 'Find your next automation in the work you already do' */}
        <WorkflowBuilderSection />

        {/* 7. 6-Card Capability Grid: 'Use your computer history across models and operating systems' */}
        <FeaturesSection />

        {/* 8. Big Metallic Wordmark Display: 'WhistleCode — Build your workflow memory.' */}
        <WordmarkSection onLaunch={() => onLaunch()} />

        {/* 9. FAQ Accordion: 'Straight answers about capture, privacy, reliability...' */}
        <FAQSection />
      </main>

      {/* 10. Pre-Footer Call to Action Banner & Multi-Column Footer */}
      <LandingFooter onLaunch={() => onLaunch()} />
    </div>
  );
};
