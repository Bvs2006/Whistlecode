import React from "react";

export interface WhistleLogoProps {
  size?: number | string;
  variant?: "color" | "monochrome" | "hero" | "image";
  showText?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * WhistleLogo - Official WhistleCode logo component.
 * Ultra-sharp, scalable vector representation of the isometric whistle mark + monospace wordmark.
 */
export const WhistleLogo: React.FC<WhistleLogoProps> = ({
  size = 28,
  showText = false,
  className = "",
  style = {},
}) => {
  const pixelSize = typeof size === "number" ? size : parseInt(String(size), 10) || 28;

  // Crisp SVG isometric whistle mark (scales infinitely without pixelation)
  const whistleIcon = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        width: pixelSize,
        height: pixelSize,
        display: "block",
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <g stroke="#262624" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {/* Back Lanyard Ring Loop */}
        <path d="M48.5 44 C53 43 55 38 54 34 C53 30 49 28 45.5 30" fill="#FFFFFF" strokeWidth="2.4" />
        
        {/* Cylindrical Depth / Side Body */}
        <path d="M39 18 C46 22 51 28 50 36 C49 44 42 48 34 49 C30 49.5 26 48 23 45" fill="#F4F4F0" />

        {/* Mouthpiece Structure */}
        <path d="M11 25.5 L19 14.5 C20 13 22 12.5 24 13.5 L36 21 C37 21.5 37.5 23 37 24.5 L34 29" fill="#FFFFFF" />
        
        {/* Mouthpiece inner air slit */}
        <path d="M13.5 24.5 L20.5 15 C21 14.2 22 14 22.8 14.5 L25 16" fill="none" strokeWidth="2" />

        {/* Top rectangular sound exhaust chamber / window */}
        <polygon points="26,17 38,24.5 34.5,29.5 22.5,22" fill="#262624" stroke="#262624" strokeWidth="1.8" />

        {/* Main Front Circular Drum Face */}
        <circle cx="27" cy="37" r="13.5" fill="#FFFFFF" strokeWidth="2.8" />

        {/* Inner Concentric Circular Indentation */}
        <circle cx="27" cy="37" r="8" fill="#EBEBE6" strokeWidth="2.2" />

        {/* Central Pea Core / Ring Highlight */}
        <circle cx="27" cy="37" r="4.2" fill="#FFFFFF" strokeWidth="1.8" stroke="#888880" />
      </g>
    </svg>
  );

  if (!showText) {
    return (
      <div
        className={`whistle-logo-mark ${className}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          ...style,
        }}
      >
        {whistleIcon}
      </div>
    );
  }

  const fontSize = Math.max(16, Math.round(pixelSize * 0.76));

  return (
    <div
      className={`whistle-logo-lockup ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        textDecoration: "none",
        ...style,
      }}
    >
      {whistleIcon}
      <span
        style={{
          fontFamily: "'Space Mono', 'JetBrains Mono', 'SF Mono', Consolas, monospace",
          fontSize: `${fontSize}px`,
          fontWeight: 700,
          letterSpacing: "-0.035em",
          color: "#262624",
          lineHeight: 1,
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        }}
      >
        WhistleCode
      </span>
    </div>
  );
};
