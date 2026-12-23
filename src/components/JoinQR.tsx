"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** "Scan to join" QR pointing at the quiz page on this same host — for the big screen. */
export function JoinQR({ path = "/quiz", big = false }: { path?: string; big?: boolean }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const target = new URL(path, window.location.origin).href;
    QRCode.toString(target, { type: "svg", margin: 1, color: { dark: "#24104f", light: "#fff6e0" } })
      .then((s) => {
        setSvg(s);
        setUrl(target.replace(/^https?:\/\//, ""));
      })
      .catch(() => {});
  }, [path]);

  if (!svg) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-rice/95 p-2.5 pr-4 text-cs-deep shadow-xl shadow-black/30">
      <div className={`${big ? "h-[clamp(4.5rem,12.5vh,10rem)] w-[clamp(4.5rem,12.5vh,10rem)]" : "h-20 w-20"} shrink-0 [&_svg]:h-full [&_svg]:w-full`} dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="leading-tight">
        <p className={`font-display font-bold text-maroon ${big ? "text-[clamp(1.1rem,2.6vh,2rem)]" : "text-lg"}`}>Scan to play!</p>
        <p className={`text-cs-deep/70 ${big ? "text-[clamp(0.75rem,1.6vh,1.2rem)]" : "text-xs"}`}>Quiz Arena on your phone</p>
        <p className="mt-1 max-w-[11rem] truncate text-[11px] font-semibold text-cs-violet">{url}</p>
      </div>
    </div>
  );
}
