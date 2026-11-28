import React, { useState, type FormEvent } from "react";
import { WhistleLogo } from "../brand/WhistleLogo";

interface HeroSectionProps {
  onLaunch: (prompt?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunch }) => {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLaunch(prompt.trim() || undefined);
  };

  const handleScrollToHowItWorks = (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.querySelector("#how-it-works");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="wc-hero" id="top" aria-labelledby="hero-heading">
      <div className="wc-container">
        <div className="wc-hero-content">
          <div className="wc-hero-mascot-row">
            <WhistleLogo variant="monochrome" size={32} />
          </div>

          <h1 id="hero-heading" className="wc-hero-title-mono">
            Teach tasks once.<br />
            Automate with control.
          </h1>

          <p className="wc-hero-subtitle">
            Demonstrate a task in your browser or describe it in plain English. WhistleCode synthesizes transparent, deterministic workflows across your applications — with human approvals at every critical step.
          </p>

          <div className="wc-hero-ctas">
            <button
              type="button"
              className="wc-btn-black-pill"
              onClick={() => onLaunch()}
            >
              Get Started Free
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>

            <a
              href="#how-it-works"
              className="wc-btn-secondary-pill"
              onClick={handleScrollToHowItWorks}
            >
              See How It Works
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
            </a>
          </div>

          {/* Quick-Prompt Composer Bar */}
          <form className="wc-hero-prompt-bar" onSubmit={handleSubmit}>
            <span className="wc-prompt-icon">✦</span>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe a workflow, e.g. Triage support tickets in Zendesk and draft Slack updates..."
              className="wc-hero-prompt-input"
            />
            <button type="submit" className="wc-hero-prompt-submit" aria-label="Send prompt">
              <span>Automate</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
