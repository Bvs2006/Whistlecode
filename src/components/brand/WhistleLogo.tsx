import React from "react";

export interface WhistleLogoProps {
  size?: number | string;
  variant?: "color" | "monochrome" | "hero";
  showText?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * WhistleLogo - Official WhistleBot mascot logo component.
 * Modeled from Figma Design "Meet Whistle" (THINK · MAP · BUILD).
 */
export const WhistleLogo: React.FC<WhistleLogoProps> = ({
  size = 28,
  variant = "color",
  showText = false,
  className = "",
  style = {},
}) => {
  const pixelSize = typeof size === "number" ? `${size}px` : size;

  const isMonochrome = variant === "monochrome";
  const bodyColor = isMonochrome ? "currentColor" : "#111612";
  const faceColor = isMonochrome ? "transparent" : "#D4FF32";
  const featureColor = isMonochrome ? "currentColor" : "#111612";

  const mascotSvg = (
    <svg
      viewBox="0 0 160 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        width: pixelSize,
        height: "auto",
        aspectRatio: "160 / 110",
        display: "block",
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {/* Top Antenna Notch */}
      <rect x="68" y="11" width="6" height="9" rx="2" fill={bodyColor} />

      {/* Main Whistle Silhouette Body & Right Mouthpiece */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="
          M42 20
          C29 20 22 28 22 41
          C26 44 28 49 28 55
          C28 61 26 66 22 69
          C22 82 29 90 42 90
          H96
          C107 90 114 83 114 74
          H138
          C143 74 146 70 146 65
          V54
          C146 49 143 45 138 45
          H136
          V40
          C136 38 134 37 132 38
          L126 42
          H114
          C114 29 107 20 96 20
          Z
          M114 55
          C114 52.8 115.8 51 118 51
          H134
          C136.2 51 138 52.8 138 55
          C138 57.2 136.2 59 134 59
          H118
          C115.8 59 114 57.2 114 55
          Z
        "
        fill={bodyColor}
      />

      {/* Inner Face Screen (Neon Lime in color mode) */}
      <rect
        x="34"
        y="31"
        width="60"
        height="48"
        rx="17"
        fill={faceColor}
        stroke={isMonochrome ? "currentColor" : "none"}
        strokeWidth={isMonochrome ? "3" : "0"}
      />

      {/* Eyes */}
      <rect x="49" y="45" width="6" height="12" rx="3" fill={featureColor} />
      <rect x="73" y="45" width="6" height="12" rx="3" fill={featureColor} />

      {/* Friendly Smile */}
      <path
        d="M51 64 Q64 74 77 64"
        stroke={featureColor}
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );

  if (variant === "hero") {
    return (
      <div
        className={`whistle-logo-hero-badge ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "14px",
          padding: "8px 16px 8px 10px",
          background: "linear-gradient(135deg, rgba(212, 255, 50, 0.12) 0%, rgba(17, 22, 18, 0.4) 100%)",
          border: "1px solid rgba(212, 255, 50, 0.3)",
          borderRadius: "9999px",
          boxShadow: "0 4px 20px -2px rgba(212, 255, 50, 0.15)",
          ...style,
        }}
      >
        <div
          style={{
            width: pixelSize,
            height: pixelSize,
            background: "#D4FF32",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "4px",
            boxShadow: "0 0 12px rgba(212, 255, 50, 0.5)",
          }}
        >
          {mascotSvg}
        </div>
        <div style={{ display: "flex", flexDirection: "column", textAlign: "left" }}>
          <span style={{ fontSize: "0.875rem", fontWeight: 800, color: "#FAF9F5", letterSpacing: "0.02em" }}>
            Meet Whistle
          </span>
          <span style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#D4FF32", letterSpacing: "0.12em" }}>
            THINK · MAP · BUILD
          </span>
        </div>
      </div>
    );
  }

  if (showText) {
    return (
      <div
        className={`whistle-logo-wrap ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "10px",
          ...style,
        }}
      >
        {mascotSvg}
        <span
          style={{
            fontFamily: "var(--wc-font-sans, -apple-system, sans-serif)",
            fontWeight: 800,
            fontSize: "1rem",
            letterSpacing: "0.03em",
            color: "currentColor",
          }}
        >
          WHISTLE<span style={{ color: "#D4FF32" }}>CODE</span>
        </span>
      </div>
    );
  }

  return (
    <div
      className={`whistle-logo-icon ${className}`}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", ...style }}
    >
      {mascotSvg}
    </div>
  );
};
