// "Save / share image" dialog: preview, then Save image and Share.
"use client";

import { ImageIcon, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ImageActions } from "@/components/image-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Recipe } from "@/features/builder/catalog";
import { tasteProfile } from "@/features/builder/taste";
import { GOLD_RIM_LEVEL } from "@/features/rewards/levels";
import { renderShareImage } from "./render-share-image";

export function ShareImageButton({
  recipe,
  name,
  level,
  label = "Save / share image",
  variant = "outline",
}: {
  recipe: Recipe;
  name: string;
  level: number;
  label?: string;
  variant?: "outline" | "ghost" | "secondary";
}) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const blobRef = useRef<Blob | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let url: string | null = null;
    renderShareImage({
      recipe,
      name,
      taste: tasteProfile(recipe),
      goldRim: level >= GOLD_RIM_LEVEL,
    })
      .then(({ blob }) => {
        if (cancelled) return;
        blobRef.current = blob;
        if (!blob) return setFailed(true);
        url = URL.createObjectURL(blob);
        setPreview(url);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      setPreview(null);
      setFailed(false);
      blobRef.current = null;
    };
  }, [open, recipe, name, level]);

  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "drink";

  return (
    <>
      <Button variant={variant} className="h-11" onClick={() => setOpen(true)}>
        <ImageIcon aria-hidden />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Share your drink</DialogTitle>
            <DialogDescription>A 1080 × 1350 picture of {name}.</DialogDescription>
          </DialogHeader>
          <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl bg-muted">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- blob URL preview
              <img
                src={preview}
                alt={`Share image of ${name}`}
                className="size-full object-cover"
              />
            ) : failed ? (
              <p className="px-6 text-center text-sm text-muted-foreground">
                Couldn&apos;t create the image. Try again.
              </p>
            ) : (
              <Loader2 className="animate-spin text-muted-foreground" aria-label="Creating image" />
            )}
          </div>
          <ImageActions
            makeBlob={async () => blobRef.current}
            filename={`coffeemate-${slug}.png`}
            shareTitle={name}
            shareText="Made with CoffeeMate"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
