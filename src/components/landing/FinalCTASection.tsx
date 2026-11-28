import React from "react";

interface FinalCTASectionProps {
  onLaunch: () => void;
}

export const FinalCTASection: React.FC<FinalCTASectionProps> = ({ onLaunch }) => {
  const handleScrollToHowItWorks = (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.querySelector("#how-it-works");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="wc-final-cta" aria-labelledby="final-cta-heading">
      <div className="wc-container">
        <div className="wc-final-cta-content">
          <div className="wc-badge-eyebrow">
            <span className="wc-badge-dot" aria-hidden="true" />
            AUTOMATE TODAY
          </div>

          <h2 id="final-cta-heading">
            Spend Less Time Repeating. <br />
            <span className="wc-lime-highlight">More Time Building.</span>
          </h2>

          <p>
            Give your AI agent a task, connect your tools, and let WHISTLECODE handle the repetitive work while you maintain complete operational control.
          </p>

          <div className="wc-final-cta-buttons">
            <button
              type="button"
              className="wc-btn wc-btn-primary"
              style={{ padding: "14px 32px", fontSize: "1.0625rem" }}
              onClick={onLaunch}
            >
              Get Started Free <span>→</span>
            </button>
            <a
              href="#how-it-works"
              className="wc-btn wc-btn-secondary"
              style={{ padding: "14px 32px", fontSize: "1.0625rem" }}
              onClick={handleScrollToHowItWorks}
            >
              Explore How It Works
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
