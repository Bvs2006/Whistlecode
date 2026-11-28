import React from "react";

interface LandingFooterProps {
  onLaunch: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({ onLaunch }) => {
  const handleScroll = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <footer className="wc-footer" role="contentinfo">
      <div className="wc-container">
        <div className="wc-footer-grid">
          <div className="wc-footer-col" style={{ maxWidth: "280px" }}>
            <a href="#top" className="wc-nav-brand" style={{ marginBottom: "16px", display: "inline-flex" }}>
              <div className="wc-nav-brand-mark" aria-hidden="true">
                <img src="/whistlecode-mark.svg" alt="" width={24} height={24} />
              </div>
              <span className="wc-nav-brand-text">
                WHISTLE<span>CODE</span>
              </span>
            </a>
            <p style={{ fontSize: "0.8125rem", color: "var(--wc-text-secondary)", lineHeight: 1.6 }}>
              The AI-powered agentic automation platform. Automate the work. Stay in control.
            </p>
          </div>

          <div className="wc-footer-col">
            <h4>Product</h4>
            <ul className="wc-footer-links">
              <li>
                <a href="#features" onClick={(e) => handleScroll(e, "#features")}>Features</a>
              </li>
              <li>
                <a href="#how-it-works" onClick={(e) => handleScroll(e, "#how-it-works")}>How It Works</a>
              </li>
              <li>
                <a href="#integrations" onClick={(e) => handleScroll(e, "#integrations")}>Integrations</a>
              </li>
              <li>
                <a href="#use-cases" onClick={(e) => handleScroll(e, "#use-cases")}>Use Cases</a>
              </li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <h4>Resources</h4>
            <ul className="wc-footer-links">
              <li>
                <button type="button" onClick={onLaunch} style={{ background: "none", border: "none", padding: 0, color: "inherit", cursor: "pointer", font: "inherit" }}>
                  Workspace Demo
                </button>
              </li>
              <li>
                <a href="#record-replay" onClick={(e) => handleScroll(e, "#record-replay")}>Recording Studio</a>
              </li>
              <li>
                <a href="#security" onClick={(e) => handleScroll(e, "#security")}>Security Architecture</a>
              </li>
              <li>
                <a href="#faq" onClick={(e) => handleScroll(e, "#faq")}>FAQ</a>
              </li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <h4>Governance</h4>
            <ul className="wc-footer-links">
              <li>
                <a href="#transparency" onClick={(e) => handleScroll(e, "#transparency")}>Human Approvals</a>
              </li>
              <li>
                <a href="#security" onClick={(e) => handleScroll(e, "#security")}>Audit Trail</a>
              </li>
              <li>
                <a href="#security" onClick={(e) => handleScroll(e, "#security")}>Local Vault</a>
              </li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <h4>Developer</h4>
            <ul className="wc-footer-links">
              <li>
                <span style={{ color: "var(--wc-lime)", fontSize: "0.75rem", fontWeight: 700 }}>
                  ● v0.1.0 PREVIEW
                </span>
              </li>
              <li>
                <span style={{ color: "#66726A", fontSize: "0.75rem" }}>
                  FastAPI + React 19 + Playwright
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="wc-footer-bottom">
          <div>© {new Date().getFullYear()} WHISTLECODE. All rights reserved. Built for thoughtful, privacy-first automation.</div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Privacy-First</span>
            <span>•</span>
            <span>Local Vaulting</span>
            <span>•</span>
            <span>HMAC Signed</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
