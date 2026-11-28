import React, { useState, type FormEvent } from "react";
import { HeroProductPreview } from "./HeroProductPreview";
import { WhistleLogo } from "../brand/WhistleLogo";

interface HeroSectionProps {
  onLaunch: (prompt?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunch }) => {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLaunch(prompt.trim());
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
          <div style={{ marginBottom: "16px" }}>
            <WhistleLogo variant="hero" size={26} />
          </div>

          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            AI-POWERED AGENTIC AUTOMATION
          </div>

          <h1 id="hero-heading" className="wc-hero-title">
            Stop Repeating Tasks. <br />
            <span className="wc-lime-highlight">Let AI Do the Work.</span>
          </h1>

          <p className="wc-hero-subtitle">
            Describe a task in natural language. WHISTLECODE plans the steps, works across your connected applications, and handles repetitive digital tasks while keeping you firmly in control.
          </p>

          <div className="wc-hero-ctas">
            <button
              type="button"
              className="wc-btn wc-btn-primary"
              style={{ padding: "14px 28px", fontSize: "1.0625rem" }}
              onClick={() => onLaunch()}
            >
              Get Started
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>

            <a
              href="#how-it-works"
              className="wc-btn wc-btn-secondary"
              style={{ padding: "14px 28px", fontSize: "1.0625rem" }}
              onClick={handleScrollToHowItWorks}
            >
              See How It Works
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16" aria-hidden="true">
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
            </a>
          </div>

          {/* Quick-Prompt Composer Bar */}
          <form
            onSubmit={handleSubmit}
            style={{
              maxWidth: "680px",
              margin: "0 auto 28px auto",
              display: "flex",
              gap: "8px",
              backgroundColor: "var(--wc-surface)",
              border: "1px solid var(--wc-border)",
              borderRadius: "12px",
              padding: "6px 8px 6px 16px",
              boxShadow: "var(--wc-shadow-md)"
            }}
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="E.g. Triage support tickets in my browser and draft Slack updates..."
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                color: "#F4F6F2",
                fontSize: "0.9375rem",
                outline: "none",
                fontFamily: "inherit"
              }}
              aria-label="Enter a task to automate"
            />
            <button
              type="submit"
              className="wc-btn wc-btn-primary"
              style={{ padding: "8px 18px", fontSize: "0.875rem" }}
            >
              Try in Workspace ↗
            </button>
          </form>

          <div className="wc-hero-trust-bar">
            <span className="wc-trust-item">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              HMAC cryptographic approval
            </span>
            <span className="wc-trust-item">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Local-first sandbox execution
            </span>
            <span className="wc-trust-item">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M3 8l3 3 7-7" />
              </svg>
              Deterministic postcondition checks
            </span>
          </div>
        </div>

        {/* Realistic Product UI Simulation Preview */}
        <HeroProductPreview />
      </div>
    </section>
  );
};
