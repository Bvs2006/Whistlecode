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
              <span className="wc-apple-icon"></span>
              <span>Download the App</span>
            </button>
            <span className="wc-wordmark-platforms">Available for macOS, Windows & Linux</span>
          </div>
        </div>
      </div>
    </section>
  );
};
