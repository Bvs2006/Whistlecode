import React from "react";

interface WordmarkSectionProps {
  onLaunch?: () => void;
}

export const WordmarkSection: React.FC<WordmarkSectionProps> = ({ onLaunch }) => {
  return (
    <section className="wc-wordmark-section" aria-label="Brand Wordmark Display">
      <div className="wc-container">
        <div className="wc-wordmark-inner">
          {/* Big Chrome Metallic Display Wordmark */}
          <div className="wc-chrome-wordmark-wrap">
            <h1 className="wc-chrome-wordmark-text">
              WhistleCode
            </h1>
          </div>

          <p className="wc-wordmark-subtitle">
            Build your workflow memory.
          </p>

          <div className="wc-wordmark-cta-wrap">
            <button
              type="button"
              className="wc-btn-black-pill"
              onClick={onLaunch}
            >
              <span>Open WhistleCode Workspace</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
            <span className="wc-wordmark-platforms">Enterprise-ready automation across Web, Cloud & Desktop</span>
          </div>
        </div>
      </div>
    </section>
  );
};
