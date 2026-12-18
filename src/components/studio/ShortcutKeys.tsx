"use client";

import { useEffect, useState } from "react";
import { formatCommandShortcut } from "@/lib/command-shortcuts";

export function ShortcutKeys({ shortcut, className = "" }: { shortcut: string; className?: string }) {
  const [platform, setPlatform] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setPlatform(window.navigator.userAgent), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const formatted = formatCommandShortcut(shortcut, platform);
  return (
    <span className={`km-shortcut${className ? ` ${className}` : ""}`} aria-label={formatted}>
      {formatted.split("+").map((part, index) => (
        <span key={`${part}-${index}`}>
          {index > 0 ? <span aria-hidden="true">{" + "}</span> : null}
          <kbd>{part}</kbd>
        </span>
      ))}
    </span>
  );
}
