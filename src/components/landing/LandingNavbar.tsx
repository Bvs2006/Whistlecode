import React, { useState } from "react";
import { WhistleLogo } from "../brand/WhistleLogo";

interface LandingNavbarProps {
  onLaunch: (prompt?: string) => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({ onLaunch }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="wc-sticky-header-container" role="banner">
      <div className="wc-nav-frame-outer">
        {/* 4 Technical Corner Registration Brackets */}
        <span className="wc-nav-corner wc-corner-tl" aria-hidden="true" />
        <span className="wc-nav-corner wc-corner-tr" aria-hidden="true" />
        <span className="wc-nav-corner wc-corner-bl" aria-hidden="true" />
        <span className="wc-nav-corner wc-corner-br" aria-hidden="true" />

        {/* Floating White Navbar Inner Pill */}
        <div className="wc-nav-inner-pill">
          {/* Left: Brand Lockup & Navigation Links */}
          <div className="wc-nav-left-group">
            <a href="#top" className="wc-nav-brand-lockup" aria-label="WhistleCode Home">
              <div className="wc-nav-logo-squircle" aria-hidden="true">
                <WhistleLogo size={18} />
              </div>
              <span className="wc-nav-brand-text">WhistleCode</span>
            </a>

            <nav className="wc-nav-menu-desktop" aria-label="Main Navigation">
              <a
                href="#how-it-works"
                className="wc-nav-link-item"
                onClick={(e) => handleNavClick(e, "#how-it-works")}
              >
                How It Works
              </a>
              <a
                href="#ask-ai"
                className="wc-nav-link-item"
                onClick={(e) => handleNavClick(e, "#ask-ai")}
              >
                Ask AI
              </a>
              <a
                href="#workflow-builder"
                className="wc-nav-link-item"
                onClick={(e) => handleNavClick(e, "#workflow-builder")}
              >
                Workflow Builder
              </a>
              <a
                href="#features"
                className="wc-nav-link-item"
                onClick={(e) => handleNavClick(e, "#features")}
              >
                Connectors
              </a>
              <a
                href="#faq"
                className="wc-nav-link-item"
                onClick={(e) => handleNavClick(e, "#faq")}
              >
                FAQ
              </a>
            </nav>
          </div>

          {/* Right: Actions */}
          <div className="wc-nav-right-group">
            <button
              type="button"
              className="wc-nav-signin-text"
              onClick={() => onLaunch()}
            >
              Sign In
            </button>

            <button
              type="button"
              className="wc-nav-action-btn"
              onClick={() => onLaunch()}
            >
              <span>Get Started</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>

            {/* Mobile Toggle */}
            <button
              type="button"
              className="wc-nav-mobile-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                {mobileOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="wc-nav-mobile-dropdown">
          <a href="#how-it-works" className="wc-mobile-link" onClick={(e) => handleNavClick(e, "#how-it-works")}>
            How It Works
          </a>
          <a href="#ask-ai" className="wc-mobile-link" onClick={(e) => handleNavClick(e, "#ask-ai")}>
            Ask AI
          </a>
          <a href="#workflow-builder" className="wc-mobile-link" onClick={(e) => handleNavClick(e, "#workflow-builder")}>
            Workflow Builder
          </a>
          <a href="#features" className="wc-mobile-link" onClick={(e) => handleNavClick(e, "#features")}>
            Connectors
          </a>
          <a href="#faq" className="wc-mobile-link" onClick={(e) => handleNavClick(e, "#faq")}>
            FAQ
          </a>
          <div style={{ marginTop: "12px" }}>
            <button type="button" className="wc-nav-action-btn" style={{ width: "100%", justifyContent: "center" }} onClick={() => onLaunch()}>
              Get Started Free
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
