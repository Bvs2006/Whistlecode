import React from "react";
import { WhistleLogo } from "../brand/WhistleLogo";

interface LandingFooterProps {
  onLaunch?: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({ onLaunch }) => {
  return (
    <footer className="wc-landing-footer-wrapper">
      <div className="wc-container">
        {/* Pre-Footer Banner */}
        <div className="wc-pre-footer-banner">
          <div className="wc-pre-footer-left">
            <h2 className="wc-pre-footer-title">Build your workflow memory.</h2>
            <p className="wc-pre-footer-subtitle">
              Start turning routine work into autonomous, human-approved digital workflows today.
            </p>
          </div>
          <div className="wc-pre-footer-actions">
            <button
              type="button"
              className="wc-btn-black-pill"
              onClick={onLaunch}
            >
              Open WhistleCode
            </button>
            <a
              href="#how-it-works"
              className="wc-btn-secondary-pill"
            >
              Book a Demo
            </a>
          </div>
        </div>

        {/* Multi-Column Links Grid */}
        <div className="wc-footer-links-grid">
          <div className="wc-footer-brand-col">
            <div className="wc-footer-brand-lockup">
              <WhistleLogo size={24} showText={true} />
            </div>
            <p className="wc-footer-brand-desc">
              Deterministic, human-approved agentic automation for continuous enterprise workflows.
            </p>
          </div>

          <div className="wc-footer-col">
            <div className="wc-footer-col-title">Product</div>
            <ul className="wc-footer-list">
              <li><a href="#ask-ai">Ask AI Studio</a></li>
              <li><a href="#how-it-works">Recording Studio</a></li>
              <li><a href="#workflow-builder">Workflow Builder</a></li>
              <li><a href="#features">Connectors & Integrations</a></li>
              <li><a href="#top">Releases & Changelog</a></li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <div className="wc-footer-col-title">Resources</div>
            <ul className="wc-footer-list">
              <li><a href="#top">Documentation</a></li>
              <li><a href="#top">API Reference</a></li>
              <li><a href="#top">Security Architecture</a></li>
              <li><a href="#top">Community Workflows</a></li>
              <li><a href="#top">System Status</a></li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <div className="wc-footer-col-title">Company</div>
            <ul className="wc-footer-list">
              <li><a href="#top">About</a></li>
              <li><a href="#top">Blog</a></li>
              <li><a href="#top">Careers</a></li>
              <li><a href="#top">Press Kit</a></li>
              <li><a href="#top">Contact</a></li>
            </ul>
          </div>

          <div className="wc-footer-col">
            <div className="wc-footer-col-title">Legal</div>
            <ul className="wc-footer-list">
              <li><a href="#top">Privacy Policy</a></li>
              <li><a href="#top">Terms of Service</a></li>
              <li><a href="#top">Data Subprocessors</a></li>
              <li><a href="#top">Compliance & SOC2</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="wc-footer-bottom-bar">
          <span className="wc-footer-copyright">
            © 2026 WhistleCode, Inc. All rights reserved.
          </span>
          <div className="wc-footer-socials">
            <a href="https://github.com/Bvs2006/Whistlecode" target="_blank" rel="noreferrer" aria-label="GitHub">
              GitHub
            </a>
            <a href="#top" aria-label="Twitter">
              X / Twitter
            </a>
            <a href="#top" aria-label="Discord">
              Discord
            </a>
            <a href="#top" aria-label="LinkedIn">
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
