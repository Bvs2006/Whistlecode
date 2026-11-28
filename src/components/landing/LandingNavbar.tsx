import React, { useState } from "react";
import { WhistleLogo } from "../brand/WhistleLogo";

interface LandingNavbarProps {
  onLaunch: (prompt?: string) => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({ onLaunch }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="wc-nav" role="banner">
      <div className="wc-container wc-nav-inner">
        <a href="#top" className="wc-nav-brand" aria-label="WHISTLECODE Home">
          <div className="wc-nav-brand-mark" aria-hidden="true">
            <WhistleLogo size={24} variant="color" />
          </div>
          <span className="wc-nav-brand-text">
            WHISTLE<span>CODE</span>
          </span>
        </a>

        <nav className="wc-nav-links" aria-label="Main Navigation">
          <a href="#product" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#product")}>
            Product
          </a>
          <a href="#how-it-works" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#how-it-works")}>
            How It Works
          </a>
          <a href="#features" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#features")}>
            Features
          </a>
          <a href="#record-replay" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#record-replay")}>
            Record & Replay
          </a>
          <a href="#integrations" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#integrations")}>
            Integrations
          </a>
          <a href="#transparency" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#transparency")}>
            Control & Trust
          </a>
          <a href="#faq" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#faq")}>
            FAQ
          </a>
        </nav>

        <div className="wc-nav-actions">
          <button
            type="button"
            className="wc-btn wc-btn-ghost"
            onClick={() => onLaunch()}
            aria-label="Open WhistleCode Workspace"
          >
            Open Workspace
          </button>
          <button
            type="button"
            className="wc-btn wc-btn-primary"
            onClick={() => onLaunch()}
            aria-label="Get Started with WhistleCode"
          >
            Get Started
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>

          <button
            type="button"
            className="wc-menu-toggle"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20" aria-hidden="true">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <div className={`wc-mobile-menu ${mobileMenuOpen ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Mobile Navigation">
        <a href="#product" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#product")}>
          Product
        </a>
        <a href="#how-it-works" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#how-it-works")}>
          How It Works
        </a>
        <a href="#features" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#features")}>
          Features
        </a>
        <a href="#record-replay" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#record-replay")}>
          Record & Replay
        </a>
        <a href="#integrations" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#integrations")}>
          Integrations
        </a>
        <a href="#transparency" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#transparency")}>
          Control & Trust
        </a>
        <a href="#faq" className="wc-nav-link" onClick={(e) => handleNavClick(e, "#faq")}>
          FAQ
        </a>
        <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <button type="button" className="wc-btn wc-btn-secondary" onClick={() => { setMobileMenuOpen(false); onLaunch(); }}>
            Open Workspace
          </button>
          <button type="button" className="wc-btn wc-btn-primary" onClick={() => { setMobileMenuOpen(false); onLaunch(); }}>
            Get Started
          </button>
        </div>
      </div>
    </header>
  );
};
