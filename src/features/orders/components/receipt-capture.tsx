// Wraps the receipt card so it can be saved or shared.
"use client";

import { toBlob } from "html-to-image";
import { useRef, type ReactNode } from "react";
import { ImageActions } from "@/components/image-actions";

export function ReceiptCapture({ code, children }: { code: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  async function makeBlob() {
    if (!ref.current) return null;
    const bg = getComputedStyle(document.body).backgroundColor;
    return toBlob(ref.current, { pixelRatio: 2, backgroundColor: bg, cacheBust: true });
  }

  return (
    <div className="space-y-3">
      <div ref={ref} className="rounded-3xl">
        {children}
      </div>
      <ImageActions
        makeBlob={makeBlob}
        filename={`coffeemate-${code}.png`}
        shareTitle={`CoffeeMate receipt ${code}`}
      />
    </div>
  );
}
