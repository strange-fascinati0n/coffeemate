// "Save image" and, where the browser can share files, "Share".
"use client";

import { Download, Loader2, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const FAILED = "Couldn't create the image. Try again.";

function detectFileShare(): boolean {
  try {
    const probe = new File([new Blob(["x"], { type: "image/png" })], "probe.png", {
      type: "image/png",
    });
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

const noop = () => () => {};
function useCanShareFiles() {
  return useSyncExternalStore(noop, detectFileShare, () => false);
}

export function ImageActions({
  makeBlob,
  filename,
  shareTitle,
  shareText,
}: {
  makeBlob: () => Promise<Blob | null>;
  filename: string;
  shareTitle: string;
  shareText?: string;
}) {
  const canShare = useCanShareFiles();
  const [busy, setBusy] = useState<"save" | "share" | null>(null);

  async function blobOrToast(): Promise<Blob | null> {
    try {
      const blob = await makeBlob();
      if (!blob) toast.error(FAILED);
      return blob;
    } catch {
      toast.error(FAILED);
      return null;
    }
  }

  async function save() {
    setBusy("save");
    const blob = await blobOrToast();
    setBusy(null);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function share() {
    setBusy("share");
    const blob = await blobOrToast();
    setBusy(null);
    if (!blob) return;
    const file = new File([blob], filename, { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: shareTitle, text: shareText });
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError")
        toast.error("Sharing didn't work. Try Save image.");
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" className="h-11 flex-1" onClick={save} disabled={busy !== null}>
        {busy === "save" ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : (
          <Download aria-hidden />
        )}
        Save image
      </Button>
      {canShare ? (
        <Button className="h-11 flex-1" onClick={share} disabled={busy !== null}>
          {busy === "share" ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Share2 aria-hidden />
          )}
          Share
        </Button>
      ) : null}
    </div>
  );
}
