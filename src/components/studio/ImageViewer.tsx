"use client";
import { useEffect, useRef } from "react";

// Full-screen image viewer (EU v6 luồng 25): original aspect preserved,
// explicit Close button (>=44px, token-driven), Esc closes, scrim tap closes.
export function ImageViewer({ src, alt, closeLabel, onClose }: { src: string; alt: string; closeLabel: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  return (
    <div className="km-imgviewwrap" role="dialog" aria-modal="true" aria-label={alt} data-testid="image-viewer"
      onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); } }}>
      <button type="button" className="km-imgviewscrim" aria-label={closeLabel} onClick={onClose} />
      <img className="km-imgview" src={src} alt={alt} />
      <button type="button" ref={closeRef} className="km-imgviewclose" onClick={onClose}>{closeLabel}</button>
    </div>
  );
}
