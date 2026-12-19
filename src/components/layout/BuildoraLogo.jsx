import React from "react";

/**
 * Official BUILDORA brand icon rendered from the transparent PNG asset
 * without added background layers, borders, or aspect distortion.
 */
export default function BuildoraLogo({ className = "h-[52px] w-auto", alt = "BUILDORA logo" }) {
  return (
    <img
      src="/assets/buildora-logo.png"
      alt={alt}
      width={887}
      height={777}
      draggable={false}
      className={`${className} shrink-0 object-contain select-none`}
    />
  );
}
