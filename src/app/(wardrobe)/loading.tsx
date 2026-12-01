"use client";

import { usePathname } from "next/navigation";

export default function Loading() {
  const pathname = usePathname();
  if (pathname !== "/") {
    return (
      <div className="loading" role="status" aria-label="Cargando">
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-hero" />
        <div className="skeleton skeleton-title" />
      </div>
    );
  }
  return (
    <div className="studio-home studio-loading" role="status" aria-label="Cargando inicio">
      <div aria-hidden="true">
        <div className="skeleton studio-loading-date" />
        <div className="studio-hero">
          <div className="studio-intro studio-loading-intro">
            <div className="skeleton studio-loading-eyebrow" />
            <div className="skeleton studio-loading-heading" />
            <div className="skeleton studio-loading-heading studio-loading-heading-short" />
            <div className="skeleton studio-loading-text" />
            <div className="studio-loading-actions"><div className="skeleton" /><div className="skeleton" /></div>
            <div className="skeleton studio-loading-summary" />
          </div>
          <div className="studio-feature studio-loading-feature">
            <div className="skeleton studio-loading-eyebrow" />
            <div className="studio-feature-images">{[0, 1, 2].map((index) => <div key={index} className="skeleton studio-feature-image" />)}</div>
            <div className="skeleton studio-loading-feature-title" />
            <div className="skeleton studio-loading-text" />
          </div>
        </div>
        <div className="studio-loading-weather"><div className="skeleton studio-loading-weather-icon" /><div><div className="skeleton studio-loading-text" /><div className="skeleton studio-loading-eyebrow" /></div></div>
        <div className="studio-main-grid">
          <div><div className="skeleton studio-loading-section-title" /><div className="studio-loading-cards">{[0, 1, 2, 3].map((index) => <div className="skeleton studio-loading-card" key={index} />)}</div></div>
          <div className="studio-side"><div className="skeleton studio-loading-side" /><div className="skeleton studio-loading-side" /></div>
        </div>
      </div>
    </div>
  );
}
