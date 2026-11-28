import React from "react";
import type { AppSection } from "../types";
import { WhistleLogo } from "./brand/WhistleLogo";

type HeaderProps = {
  activeSection: AppSection;
  onSearch?: (query: string) => void;
  onReturnHome?: () => void;
};

export function Header({ activeSection, onSearch, onReturnHome }: HeaderProps) {
  return (
    <header className="global-top-ribbon-ref">
      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
        {onReturnHome && (
          <button
            type="button"
            className="header-home-btn"
            onClick={onReturnHome}
            title="Return to WHISTLECODE Landing Page"
            aria-label="Return to Landing Page"
          >
            <span aria-hidden="true">←</span>
            <span>Landing Page</span>
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.8125rem", color: "var(--wc-muted)" }}>
          <span>/</span>
          <strong style={{ color: "var(--wc-text)", fontWeight: 600 }}>{activeSection}</strong>
        </div>

        {/* Search Input Box */}
        <div className="header-search-container">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            className="header-search-input"
            placeholder="Search workflows, agents, or ask anything..."
            aria-label="Search workflows, agents, or ask anything"
            onKeyDown={(e) => {
              if (e.key === "Enter" && onSearch) {
                onSearch((e.target as HTMLInputElement).value);
              }
            }}
          />
          <kbd className="search-kbd-pill">Ctrl + K</kbd>
        </div>
      </div>

      {/* Right Controls */}
      <div className="header-right-controls">
        <div className="status-online-pill">
          <span className="online-green-dot" />
          <span>Online</span>
        </div>

        <div className="header-v-divider" />

        <div className="model-selector-pill">
          <WhistleLogo size={18} variant="color" />
          <strong>WhistleCode</strong>
          <span className="dropdown-caret">▾</span>
        </div>

        <div className="notification-bell-btn" title="2 unread notifications">
          <span className="bell-icon">🔔</span>
          <span className="bell-badge">2</span>
        </div>

        <div className="header-avatar-btn">
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#212925", border: "1px solid #303A34", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 700, color: "var(--wc-lime)" }}>
            WC
          </div>
        </div>
      </div>
    </header>
  );
}
